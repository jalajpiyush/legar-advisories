import { auth } from "../lib/auth";

export interface CreateOrderParams {
  amount: number | string;
  productinfo: string;
  firstname: string;
  email: string;
  phone?: string;
  planId: string;
  couponCode?: string;
}

export interface PayUOrderResponse {
  key: string;
  txnid: string;
  amount: string;
  productinfo: string;
  firstname: string;
  email: string;
  phone: string;
  surl: string;
  furl: string;
  udf1?: string;
  udf2?: string;
  udf3?: string;
  udf4?: string;
  udf5?: string;
  hash: string;
  action: string;
}

/**
 * Cloudflare backend (/api/payu/create-order) se signed PayU params lo.
 * Backend login maangta hai, isliye Firebase ID token header mein jata hai.
 * Jawab { success, action, params } hota hai — params unwrap karke dete hain.
 * Merchant keys na hon to backend saaf error deta hai; khaali form kabhi
 * submit nahi hota (redirectToPayU bhi pehle jaanchta hai).
 */
export async function createPayUOrder(params: CreateOrderParams): Promise<PayUOrderResponse> {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error("Pehle login karein, phir payment karein.");
  }

  const token = await currentUser.getIdToken();
  const response = await fetch("/api/payu/create-order", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      amount: params.amount.toString(),
      productinfo: params.productinfo,
      firstname: params.firstname || currentUser.displayName || "Customer",
      email: params.email || currentUser.email || "",
      phone: params.phone || "",
      planId: params.planId,
      couponCode: params.couponCode || null,
      // PayU pehle backend par aaye (hash verify ho), phir backend
      // /pricing?status=success|failed par bhejta hai jise Billing padhta hai.
      surl: `${window.location.origin}/api/payu/success`,
      furl: `${window.location.origin}/api/payu/failure`,
    }),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data?.params) {
    throw new Error(
      data?.error ||
        "Payment abhi shuru nahi ho paya. Payment gateway ki keys lagi hain ya nahi, support se confirm karein."
    );
  }

  return { ...data.params, action: data.action } as PayUOrderResponse;
}

/**
 * Signed fields ke saath hidden form PayU gateway par submit karo.
 * Zaroori field khaali ho to form submit hi mat karo — saaf error do.
 */
export function redirectToPayU(payuData: PayUOrderResponse): void {
  const fields: (keyof PayUOrderResponse)[] = [
    "key",
    "txnid",
    "amount",
    "productinfo",
    "firstname",
    "email",
    "phone",
    "udf1",
    "udf2",
    "udf3",
    "udf4",
    "udf5",
    "surl",
    "furl",
    "hash",
  ];
  const missing = fields.filter((field) => field !== "phone" && !payuData[field]);
  if (!payuData.action || missing.length) {
    throw new Error(
      "Payment gateway se poori jaankari nahi mili, isliye payment shuru nahi hua. Dobara try karein ya support se sampark karein."
    );
  }

  const form = document.createElement("form");
  form.method = "POST";
  form.action = payuData.action;
  form.target = "_self";

  fields.forEach((field) => {
    if (payuData[field]) {
      const input = document.createElement("input");
      input.type = "hidden";
      input.name = field;
      input.value = payuData[field] as string;
      form.appendChild(input);
    }
  });

  document.body.appendChild(form);
  form.submit();
}

/**
 * PayU success ke baad backend callback hash-proof ke saath /pricing par
 * bhejta hai (jab server-side activation na hua ho). Login ke baad ye
 * proof backend ko do; backend hash dobara verify karke hi plan
 * activate karta hai — sirf redirect par plan nahi milta.
 */
export async function activatePayUPlan(proof: Record<string, string>): Promise<any> {
  const currentUser = auth.currentUser;
  if (!currentUser) throw new Error("Pehle login karein.");
  const token = await currentUser.getIdToken();
  const response = await fetch("/api/payu/activate", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ ...proof, status: "success" }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data?.success) {
    throw new Error(data?.error || "Plan activate nahi ho paya. Support se sampark karein.");
  }
  return data;
}
