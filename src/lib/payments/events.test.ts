// Run with: npm test
import assert from "node:assert/strict";
import { parseWebhook } from "./events";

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

test("payment.captured is read correctly", () => {
  const raw = JSON.stringify({ event: "payment.captured", payload: { payment: { entity: { id: "pay_A", order_id: "order_A", amount: 27000, status: "captured" } } } });
  assert.deepEqual(parseWebhook(raw), { type: "payment.captured", orderId: "order_A", paymentId: "pay_A", amountPaise: 27000, refundId: undefined });
});

test("order.paid uses the payment and order entities", () => {
  const raw = JSON.stringify({
    event: "order.paid",
    payload: { payment: { entity: { id: "pay_B", order_id: "order_B", amount: 9000 } }, order: { entity: { id: "order_B", amount_paid: 9000 } } },
  });
  const e = parseWebhook(raw);
  assert.equal(e?.orderId, "order_B");
  assert.equal(e?.paymentId, "pay_B");
  assert.equal(e?.amountPaise, 9000);
});

test("refund.processed gives the payment and refund ids", () => {
  const raw = JSON.stringify({ event: "refund.processed", payload: { refund: { entity: { id: "rfnd_C", payment_id: "pay_C", amount: 13500 } } } });
  const e = parseWebhook(raw);
  assert.equal(e?.type, "refund.processed");
  assert.equal(e?.paymentId, "pay_C");
  assert.equal(e?.refundId, "rfnd_C");
});

test("bad or incomplete bodies are ignored", () => {
  assert.equal(parseWebhook("not json"), null);
  assert.equal(parseWebhook("[]"), null);
  assert.equal(parseWebhook(JSON.stringify({ payload: {} })), null);
  assert.equal(parseWebhook(JSON.stringify({ event: 5 })), null);
});

test("odd amounts are not trusted", () => {
  const raw = JSON.stringify({ event: "payment.captured", payload: { payment: { entity: { id: "pay_D", order_id: "order_D", amount: "27000" } } } });
  assert.equal(parseWebhook(raw)?.amountPaise, undefined);
  const neg = JSON.stringify({ event: "payment.captured", payload: { payment: { entity: { id: "pay_D", order_id: "order_D", amount: -1 } } } });
  assert.equal(parseWebhook(neg)?.amountPaise, undefined);
});

console.log(failed === 0 ? "\nAll webhook parsing tests passed" : `\n${failed} test(s) failed`);
process.exit(failed === 0 ? 0 : 1);
