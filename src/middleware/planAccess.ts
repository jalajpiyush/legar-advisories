import { Request, Response, NextFunction } from 'express';
import { AuthRequest } from './auth';
import { adminDb } from '../lib/firebase-admin';
import { safeGetDoc, safeSetDoc } from '../services/payuBackendService';

export type PlanType = 'free' | 'individual' | 'lawyer';
export type SubscriptionStatus = 'active' | 'expired' | 'cancelled';

export function normalizePlanName(planInput: any): PlanType {
  if (!planInput) return 'free';
  const str = String(planInput).toLowerCase().trim();
  if (str.includes('lawyer') || str.includes('pro') || str.includes('enterprise')) return 'lawyer';
  if (str.includes('individual')) return 'individual';
  return 'free';
}

export function getPlanRank(plan: PlanType): number {
  switch (plan) {
    case 'lawyer': return 2;
    case 'individual': return 1;
    case 'free':
    default: return 0;
  }
}

export const FEATURE_MIN_PLANS: Record<string, PlanType> = {
  'basic_research': 'free',
  'document_summary': 'free',
  'contract_analysis': 'individual',
  'legal_notice_review': 'individual',
  'clause_explanation': 'individual',
  'export_pdf': 'individual',
  'priority_support': 'individual',
  'ocr': 'lawyer',
  'ai_contract_drafting': 'lawyer',
  'case_law_research': 'lawyer',
  'citation_support': 'lawyer',
  'client_workspace': 'lawyer',
  'team_collaboration': 'lawyer',
  'api_access': 'lawyer',
  'priority_processing': 'lawyer',
  'premium_support': 'lawyer',
};

/**
 * Fetches user plan & subscription status from Single Source of Truth:
 * users/{uid}.plan AND subscriptions/{uid}.status
 * Automatically downgrades expired subscriptions to 'free'.
 */
export async function getUserPlanAndStatus(userId: string): Promise<{
  plan: PlanType;
  subscriptionStatus: SubscriptionStatus;
  subscriptionExpiry: number | null;
  userData: any;
}> {
  if (!userId) {
    return { plan: 'free', subscriptionStatus: 'expired', subscriptionExpiry: null, userData: {} };
  }

  // 1. Read user doc
  const userDocResult = await safeGetDoc('users', userId);
  const userData = userDocResult.exists ? userDocResult.data : {};

  // 2. Read sub doc
  const subDocResult = await safeGetDoc('subscriptions', userId);
  const subData = subDocResult.exists ? subDocResult.data : {};

  let rawPlan = userData.plan || subData.plan || 'free';
  let plan = normalizePlanName(rawPlan);
  let subscriptionStatus: SubscriptionStatus = (userData.subscriptionStatus || userData.subscription_status || subData.status || 'active') as SubscriptionStatus;
  
  const expiry = userData.subscriptionExpiry || userData.subscription_expiry || subData.expiryDate || subData.end_date || null;
  const now = Date.now();

  // AUTO DOWNGRADE: if subscription is expired, revert to free immediately
  if (plan !== 'free' && ((expiry && expiry < now) || subscriptionStatus === 'expired')) {
    plan = 'free';
    subscriptionStatus = 'expired';

    // Persist auto downgrade
    await safeSetDoc('users', userId, {
      plan: 'free',
      subscriptionStatus: 'expired',
      subscription_status: 'expired',
      updatedAt: now,
      updated_at: now,
    });

    await safeSetDoc('subscriptions', userId, {
      status: 'expired',
      updatedAt: now,
      updated_at: now,
    });
  }

  return {
    plan,
    subscriptionStatus,
    subscriptionExpiry: expiry,
    userData
  };
}

/**
 * Checks and increments AI chat / document upload limits atomically
 */
export async function checkAndIncrementPlanUsage(
  userId: string,
  plan: PlanType,
  type: 'chat' | 'doc'
): Promise<{ allowed: boolean; error?: string; remaining?: number }> {
  if (!userId) return { allowed: false, error: "Authentication required" };
  // Admin transaction is the only production write path. Do not fall back to memory.
  return adminDb.runTransaction(async tx => {
    const ref = adminDb.collection("users").doc(userId);
    const snap = await tx.get(ref);
    const data = snap.data() || {};
    if (data.blocked) return { allowed: false, error: "Account blocked" };
    let effective = normalizePlanName(data.plan);
    const expiry = typeof data.subscriptionExpiry === "number" ? data.subscriptionExpiry : Date.parse(data.subscriptionExpiry || "");
    if (["expired", "cancelled", "canceled"].includes(String(data.subscriptionStatus || "").toLowerCase())
        || Number.isFinite(expiry) && expiry < Date.now()) effective = "free";
    // Never grant more than the middleware's independently evaluated plan.
    if (getPlanRank(effective) > getPlanRank(plan)) effective = plan;
    const today = new Date(Date.now() + 330 * 60_000).toISOString().slice(0, 10);
    const month = today.slice(0, 7);
    const dayKey = type === "chat" ? "chatUsedToday" : "documentUsedToday";
    const monthKey = type === "chat" ? "chatUsedMonth" : "documentUsedMonth";
    const dateKey = type === "chat" ? "lastChatDate" : "lastDocDate";
    const periodKey = type === "chat" ? "lastChatMonth" : "lastDocMonth";
    const dayUsed = data[dateKey] === today ? Math.max(0, Number(data[dayKey]) || 0) : 0;
    const monthUsed = data[periodKey] === month ? Math.max(0, Number(data[monthKey]) || 0) : 0;
    const limit = effective === "free" ? (type === "chat" ? 20 : 3) : effective === "individual" ? (type === "chat" ? 500 : 100) : -1;
    const used = effective === "free" ? dayUsed : monthUsed;
    if (limit >= 0 && used >= limit) return { allowed: false, error: "Usage limit reached" };
    tx.set(ref, { [dayKey]: dayUsed + 1, [monthKey]: monthUsed + 1, [dateKey]: today,
      [periodKey]: month, updatedAt: Date.now() }, { merge: true });
    return { allowed: true, remaining: limit < 0 ? -1 : limit - used - 1 };
  });
}

/**
 * Backend middleware enforcing plan level, feature permissions, and usage limits.
 * Return format on block: { success: false, error: "..." }
 */
export function requirePlan(
  requiredPlan: PlanType,
  options?: { featureName?: string; usageType?: 'chat' | 'doc' }
) {
  return async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        if (requiredPlan === 'free' && !options?.featureName && !options?.usageType) {
          (req as any).userPlan = 'free';
          (req as any).subscriptionStatus = 'active';
          return next();
        }
        return res.status(401).json({ success: false, error: "Unauthorized: Authentication required" });
      }

      // Single source of truth fetch (includes auto downgrade if expired)
      const { plan, subscriptionStatus } = await getUserPlanAndStatus(userId);

      const userRank = getPlanRank(plan);
      const requiredRank = getPlanRank(requiredPlan);

      // Plan tier validation
      if (userRank < requiredRank) {
        return res.status(403).json({
          success: false,
          error: `Plan upgrade required (${requiredPlan.toUpperCase()} plan needed)`,
          requiredPlan,
          currentPlan: plan
        });
      }

      // Feature specific access check
      if (options?.featureName) {
        const minPlanForFeature = FEATURE_MIN_PLANS[options.featureName] || requiredPlan;
        if (userRank < getPlanRank(minPlanForFeature)) {
          return res.status(403).json({
            success: false,
            error: `Feature '${options.featureName}' requires ${minPlanForFeature.toUpperCase()} plan.`,
            requiredPlan: minPlanForFeature,
            currentPlan: plan
          });
        }
      }

      // Usage limits check
      if (options?.usageType) {
        const usageCheck = await checkAndIncrementPlanUsage(userId, plan, options.usageType);
        if (!usageCheck.allowed) {
          return res.status(403).json({
            success: false,
            error: usageCheck.error || "Usage limit reached"
          });
        }
      }

      (req as any).userPlan = plan;
      (req as any).subscriptionStatus = subscriptionStatus;
      next();
    } catch (error: any) {
      return res.status(503).json({ success: false, error: "Plan verification unavailable. Please retry." });
    }
  };
}
