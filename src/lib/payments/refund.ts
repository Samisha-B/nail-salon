// Refund rules. The amount is always calculated on the server, never taken from the browser.
export type RefundActor = "client" | "owner";

const clampPct = (p: number) => Math.min(100, Math.max(0, Number.isFinite(p) ? p : 0));

export function computeRefund(i: {
  paidPaise: number;
  alreadyRefundedPaise: number;
  actor: RefundActor;
  clientPercent: number;
  ownerPercent: number;
}): number {
  const pct = clampPct(i.actor === "owner" ? i.ownerPercent : i.clientPercent);
  const entitled = Math.floor((Math.max(0, i.paidPaise) * pct) / 100);
  return Math.max(0, entitled - Math.max(0, i.alreadyRefundedPaise));
}

// A client may cancel a confirmed booking any time before it starts.
export function canClientCancel(i: { status: string; startMs: number; now: number }): boolean {
  return i.status === "confirmed" && i.startMs > i.now;
}
