import { readEnv } from "@/lib/env";

const API = "https://api.razorpay.com/v1";

export class RazorpayError extends Error {
  status: number;
  constructor(status: number, detail: string) {
    super(`Razorpay ${status}: ${detail}`);
    this.status = status;
  }
}

function keys() {
  const id = readEnv("RAZORPAY_KEY_ID");
  const secret = readEnv("RAZORPAY_KEY_SECRET");
  if (!id || !secret) throw new Error("Razorpay keys are not configured");
  return { id, secret };
}

async function call<T>(method: "GET" | "POST", path: string, body?: unknown): Promise<T> {
  const { id, secret } = keys();
  const res = await fetch(`${API}${path}`, {
    method,
    headers: { Authorization: `Basic ${btoa(`${id}:${secret}`)}`, "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(10_000),
  });
  const text = await res.text();
  if (!res.ok) throw new RazorpayError(res.status, text.slice(0, 300));
  return JSON.parse(text) as T;
}

export type RzOrder = { id: string; amount: number; currency: string; status: string; receipt: string | null };
export type RzPayment = { id: string; order_id: string; amount: number; status: string; captured?: boolean; amount_refunded?: number };
export type RzRefund = { id: string; payment_id: string; amount: number; status: string };

export const razorpayKeyId = () => keys().id;

export const createOrder = (i: { amountPaise: number; receipt: string; notes?: Record<string, string> }) =>
  call<RzOrder>("POST", "/orders", { amount: i.amountPaise, currency: "INR", receipt: i.receipt, notes: i.notes });

export const fetchPayment = (paymentId: string) => call<RzPayment>("GET", `/payments/${encodeURIComponent(paymentId)}`);

export const refundPayment = (i: { paymentId: string; amountPaise: number; receipt: string; notes?: Record<string, string> }) =>
  call<RzRefund>("POST", `/payments/${encodeURIComponent(i.paymentId)}/refund`, {
    amount: i.amountPaise,
    speed: "normal",
    receipt: i.receipt,
    notes: i.notes,
  });
