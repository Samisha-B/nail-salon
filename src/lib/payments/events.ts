// Turns a Razorpay webhook body into the few fields we act on. Pure, so it can be unit tested.
export type ParsedEvent = {
  type: string;
  orderId?: string;
  paymentId?: string;
  amountPaise?: number;
  refundId?: string;
};

function rec(v: unknown): Record<string, unknown> | undefined {
  return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : undefined;
}
const str = (v: unknown) => (typeof v === "string" && v ? v : undefined);
const int = (v: unknown) => (typeof v === "number" && Number.isInteger(v) && v >= 0 ? v : undefined);

export function parseWebhook(raw: string): ParsedEvent | null {
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return null;
  }
  const root = rec(json);
  const type = str(root?.event);
  if (!root || !type) return null;
  const payload = rec(root.payload);
  const pay = rec(rec(payload?.payment)?.entity);
  const ord = rec(rec(payload?.order)?.entity);
  const ref = rec(rec(payload?.refund)?.entity);
  return {
    type,
    orderId: str(pay?.order_id) ?? str(ord?.id),
    paymentId: str(pay?.id) ?? str(ref?.payment_id),
    amountPaise: int(pay?.amount),
    refundId: str(ref?.id),
  };
}
