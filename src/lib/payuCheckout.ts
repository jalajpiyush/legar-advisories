// Same-origin, server-signed PayU hosted checkout contract. No price or hash is generated in the browser.
export const PAYU_FORM_FIELDS = ["key", "txnid", "amount", "productinfo", "firstname", "email", "phone", "surl", "furl", "udf1", "udf2", "udf3", "udf4", "udf5", "hash"] as const;
export type PayUOrder = Record<typeof PAYU_FORM_FIELDS[number], string> & { action: string };
export const PAYU_PENDING_ORDER = "delalphaPayuPendingOrder";
export type PendingPayment = { uid: string; txnid: string };

export function parsePayUOrder(value: unknown, uid: string, origin: string, staging = false): PayUOrder {
  const d = value as { success?: boolean; action?: unknown; params?: Record<string, unknown> } | null;
  if (!d || d.success !== true || typeof d.action !== "string" || !d.params) throw new Error("Checkout order was not confirmed by the server.");
  if (d.action !== "https://test.payu.in/_payment" && (staging || d.action !== "https://secure.payu.in/_payment"))
    throw new Error("Invalid or unsafe checkout gateway.");
  const params = d.params;
  for (const field of PAYU_FORM_FIELDS) {
    if (typeof params[field] !== "string" || (field !== "udf5" && field !== "phone" && !params[field]))
      throw new Error("Checkout response is incomplete.");
  }
  if (params.udf1 !== uid || !/^[A-Za-z0-9_-]{1,80}$/.test(String(params.txnid)) ||
      !/^[a-fA-F0-9]{128}$/.test(String(params.hash)) ||
      !/^\d+\.\d{2}$/.test(String(params.amount)) || Number(params.amount) <= 0 ||
      params.surl !== origin + "/api/payu/success" || params.furl !== origin + "/api/payu/failure")
    throw new Error("Checkout response does not match this account or website.");
  return Object.fromEntries([["action", d.action], ...PAYU_FORM_FIELDS.map(key => [key, params[key]])]) as PayUOrder;
}

export function requireMatchingQuote(order: PayUOrder, quotedAmount: number | string): PayUOrder {
  if (!Number.isFinite(Number(quotedAmount)) || Math.round(Number(quotedAmount) * 100) !== Math.round(Number(order.amount) * 100))
    throw new Error("The server price changed. Refresh pricing before starting payment.");
  return order;
}

export function readPendingPayment(storage: Pick<Storage, "getItem">): PendingPayment | null {
  try {
    const v = JSON.parse(storage.getItem(PAYU_PENDING_ORDER) || "null");
    return typeof v?.uid === "string" && typeof v?.txnid === "string" ? { uid: v.uid, txnid: v.txnid } : null;
  } catch { return null; }
}

export function paymentMatchesProfile(pending: PendingPayment | null, uid: string, profile: any): boolean {
  if (!pending || pending.uid !== uid || profile?.lastPaymentTxnId !== pending.txnid) return false;
  const status = String(profile.subscriptionStatus || profile.subscription_status || "").toLowerCase();
  const rawExpiry = profile.subscriptionExpiry ?? profile.subscription_expiry;
  const expiry = typeof rawExpiry?.toMillis === "function" ? rawExpiry.toMillis() : new Date(rawExpiry).getTime();
  return status === "active" && Number.isFinite(expiry) && expiry > Date.now();
}
