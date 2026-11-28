import { canClientCancel, computeRefund, type RefundActor } from "./refund";

export type CancelPlan = { ok: true; refundPaise: number } | { ok: false; reason: "not_cancellable" | "started" };

// Decides whether a cancellation is allowed and how much to refund. Pure, so it is unit tested.
export function planCancel(i: {
  status: string;
  startMs: number;
  now: number;
  actor: RefundActor;
  paidPaise: number;
  alreadyRefundedPaise: number;
  clientPercent: number;
  ownerPercent: number;
}): CancelPlan {
  if (i.actor === "client") {
    if (i.status !== "confirmed") return { ok: false, reason: "not_cancellable" };
    if (!canClientCancel({ status: i.status, startMs: i.startMs, now: i.now })) return { ok: false, reason: "started" };
  } else if (i.status !== "confirmed" && i.status !== "held") {
    return { ok: false, reason: "not_cancellable" };
  }
  const refundPaise = computeRefund({
    paidPaise: i.paidPaise,
    alreadyRefundedPaise: i.alreadyRefundedPaise,
    actor: i.actor,
    clientPercent: i.clientPercent,
    ownerPercent: i.ownerPercent,
  });
  return { ok: true, refundPaise };
}
