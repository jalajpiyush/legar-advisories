import { auth } from "../lib/auth";
import { PAYU_FORM_FIELDS, PAYU_PENDING_ORDER, parsePayUOrder, requireMatchingQuote, type PayUOrder } from "../lib/payuCheckout";

export interface CreateOrderParams {
  amount: number | string;
  productinfo: string;
  firstname: string;
  email: string;
  phone?: string;
  planId: string;
  couponCode?: string;
}

export type PayUOrderResponse = PayUOrder;

export async function createPayUOrder(params: CreateOrderParams): Promise<PayUOrderResponse> {
  const currentUser = auth.currentUser;
  if (!currentUser) throw new Error("User must be authenticated to initiate payment.");
  const token = await currentUser.getIdToken();
  if (auth.currentUser?.uid !== currentUser.uid) throw new Error("Account changed. Please try again.");
  // Delalpha Pages serves the authoritative PayU endpoint. No legacy cross-origin or Razorpay fallback.
  const response = await fetch("/api/payu/create-order", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ planId: params.planId, couponCode: params.couponCode || "",
      firstname: params.firstname || currentUser.displayName || "Customer",
      email: currentUser.email || params.email, phone: params.phone || "" }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(typeof data.error === "string" ? data.error : "Unable to create a secure payment order.");
  if (auth.currentUser?.uid !== currentUser.uid) throw new Error("Account changed. Please try again.");
  return requireMatchingQuote(parsePayUOrder(data, currentUser.uid, window.location.origin, import.meta.env?.VITE_REQUIRE_STAGING_FIREBASE === "true"), params.amount);
}

export function redirectToPayU(order: PayUOrderResponse): void {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error("Sign in before checkout.");
  const verified = parsePayUOrder({ success: true, action: order.action, params: order }, uid, window.location.origin,
    import.meta.env?.VITE_REQUIRE_STAGING_FIREBASE === "true");
  // Store only the order identity (not the callback hash or customer data) to match server activation on return.
  try { sessionStorage.setItem(PAYU_PENDING_ORDER, JSON.stringify({ uid, txnid: verified.txnid })); } catch {}
  const form = document.createElement("form");
  form.method = "POST";
  form.action = verified.action;
  form.target = "_self";
  for (const field of PAYU_FORM_FIELDS) {
    const input = document.createElement("input");
    input.type = "hidden";
    input.name = field;
    input.value = verified[field]; // Preserve all UDF fields, including an empty coupon field.
    form.appendChild(input);
  }
  document.body.appendChild(form);
  form.submit();
}
