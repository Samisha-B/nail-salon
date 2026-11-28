// Run with: npm test
import assert from "node:assert/strict";
import { planCancel } from "./plan";

let failed = 0;
function test(name: string, fn: () => void) {
  try {
    fn();
    console.log("ok   " + name);
  } catch (e) {
    failed++;
    console.log("FAIL " + name);
    console.log(e);
  }
}

const now = Date.UTC(2026, 11, 1, 5, 0);
const future = now + 24 * 3_600_000;
const base = { startMs: future, now, paidPaise: 27000, alreadyRefundedPaise: 0, clientPercent: 50, ownerPercent: 100 };

test("client cancelling a confirmed future booking gets 50%", () => {
  assert.deepEqual(planCancel({ ...base, status: "confirmed", actor: "client" }), { ok: true, refundPaise: 13500 });
});

test("client cannot cancel a held, expired or cancelled booking", () => {
  for (const status of ["held", "expired", "cancelled", "completed"]) {
    assert.deepEqual(planCancel({ ...base, status, actor: "client" }), { ok: false, reason: "not_cancellable" }, status);
  }
});

test("client cannot cancel once the appointment has started", () => {
  assert.deepEqual(planCancel({ ...base, startMs: now - 1, status: "confirmed", actor: "client" }), { ok: false, reason: "started" });
});

test("owner cancelling a confirmed booking refunds 100%", () => {
  assert.deepEqual(planCancel({ ...base, status: "confirmed", actor: "owner" }), { ok: true, refundPaise: 27000 });
});

test("owner cancelling a booking with nothing paid refunds nothing", () => {
  assert.deepEqual(planCancel({ ...base, paidPaise: 0, status: "held", actor: "owner" }), { ok: true, refundPaise: 0 });
});

test("owner cannot cancel finished or already cancelled bookings", () => {
  for (const status of ["cancelled", "completed", "expired"]) {
    assert.deepEqual(planCancel({ ...base, status, actor: "owner" }), { ok: false, reason: "not_cancellable" }, status);
  }
});

test("a refund already paid is not paid twice", () => {
  assert.deepEqual(planCancel({ ...base, alreadyRefundedPaise: 13500, status: "confirmed", actor: "client" }), { ok: true, refundPaise: 0 });
});

console.log(failed === 0 ? "\nAll cancellation plan tests passed" : `\n${failed} test(s) failed`);
process.exit(failed === 0 ? 0 : 1);
