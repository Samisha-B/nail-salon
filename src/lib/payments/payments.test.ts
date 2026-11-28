// Run with: npm test
import assert from "node:assert/strict";
import { safeEqual, verifyPaymentSignature, verifyWebhookSignature } from "./signature";
import { canClientCancel, computeRefund } from "./refund";
import { newToken } from "../booking/token";

let failed = 0;
async function test(name: string, fn: () => void | Promise<void>) {
  try {
    await fn();
    console.log("ok   " + name);
  } catch (e) {
    failed++;
    console.log("FAIL " + name);
    console.log(e);
  }
}

// Known-answer vectors computed independently with Python hmac/hashlib.
const PAY_SIG = "4e29c3db4c2941c4f1b1845d71c004542e3b6439806ce9aeef5e5d9d291c48fe";
const HOOK_BODY = JSON.stringify({ event: "payment.captured", payload: { payment: { entity: { id: "pay_TEST456", order_id: "order_TEST123" } } } });
const HOOK_SIG = "504715dc3f4d86f32c8fa3721a1a25fcda638517687134ba011c7e8406489b41";

async function main() {
  await test("payment signature: correct one is accepted", async () => {
    assert.equal(await verifyPaymentSignature("order_TEST123", "pay_TEST456", PAY_SIG, "test_key_secret"), true);
  });
  await test("payment signature: uppercase hex is accepted", async () => {
    assert.equal(await verifyPaymentSignature("order_TEST123", "pay_TEST456", PAY_SIG.toUpperCase(), "test_key_secret"), true);
  });
  await test("payment signature: wrong order id is rejected", async () => {
    assert.equal(await verifyPaymentSignature("order_OTHER", "pay_TEST456", PAY_SIG, "test_key_secret"), false);
  });
  await test("payment signature: swapped order and payment ids are rejected", async () => {
    assert.equal(await verifyPaymentSignature("pay_TEST456", "order_TEST123", PAY_SIG, "test_key_secret"), false);
  });
  await test("payment signature: wrong secret is rejected", async () => {
    assert.equal(await verifyPaymentSignature("order_TEST123", "pay_TEST456", PAY_SIG, "other_secret"), false);
  });
  await test("payment signature: empty values are rejected", async () => {
    assert.equal(await verifyPaymentSignature("order_TEST123", "pay_TEST456", "", "test_key_secret"), false);
    assert.equal(await verifyPaymentSignature("", "pay_TEST456", PAY_SIG, "test_key_secret"), false);
  });
  await test("webhook signature: correct one is accepted", async () => {
    assert.equal(await verifyWebhookSignature(HOOK_BODY, HOOK_SIG, "whsec_test"), true);
  });
  await test("webhook signature: a changed body is rejected", async () => {
    assert.equal(await verifyWebhookSignature(HOOK_BODY.replace("pay_TEST456", "pay_EVIL"), HOOK_SIG, "whsec_test"), false);
  });
  await test("webhook signature: wrong secret is rejected", async () => {
    assert.equal(await verifyWebhookSignature(HOOK_BODY, HOOK_SIG, "nope"), false);
  });
  await test("safeEqual compares correctly", () => {
    assert.equal(safeEqual("abc", "abc"), true);
    assert.equal(safeEqual("abc", "abd"), false);
    assert.equal(safeEqual("abc", "abcd"), false);
  });

  const rules = { clientPercent: 50, ownerPercent: 100 };
  await test("refund: client gets 50% of the deposit", () => {
    assert.equal(computeRefund({ paidPaise: 27000, alreadyRefundedPaise: 0, actor: "client", ...rules }), 13500);
  });
  await test("refund: owner cancellation gives 100%", () => {
    assert.equal(computeRefund({ paidPaise: 27000, alreadyRefundedPaise: 0, actor: "owner", ...rules }), 27000);
  });
  await test("refund: odd paise round down", () => {
    assert.equal(computeRefund({ paidPaise: 10001, alreadyRefundedPaise: 0, actor: "client", ...rules }), 5000);
  });
  await test("refund: never more than what is left", () => {
    assert.equal(computeRefund({ paidPaise: 27000, alreadyRefundedPaise: 20000, actor: "owner", ...rules }), 7000);
    assert.equal(computeRefund({ paidPaise: 27000, alreadyRefundedPaise: 13500, actor: "client", ...rules }), 0);
    assert.equal(computeRefund({ paidPaise: 27000, alreadyRefundedPaise: 27000, actor: "owner", ...rules }), 0);
  });
  await test("refund: percentages are clamped", () => {
    assert.equal(computeRefund({ paidPaise: 1000, alreadyRefundedPaise: 0, actor: "client", clientPercent: 150, ownerPercent: 100 }), 1000);
    assert.equal(computeRefund({ paidPaise: 1000, alreadyRefundedPaise: 0, actor: "client", clientPercent: -5, ownerPercent: 100 }), 0);
    assert.equal(computeRefund({ paidPaise: 1000, alreadyRefundedPaise: 0, actor: "client", clientPercent: Number.NaN, ownerPercent: 100 }), 0);
  });
  await test("refund: nothing paid means nothing to refund", () => {
    assert.equal(computeRefund({ paidPaise: 0, alreadyRefundedPaise: 0, actor: "owner", ...rules }), 0);
  });

  const now = Date.UTC(2026, 11, 1, 5, 0);
  await test("client cancel: confirmed future booking is allowed", () => {
    assert.equal(canClientCancel({ status: "confirmed", startMs: now + 3_600_000, now }), true);
  });
  await test("client cancel: held, cancelled or expired bookings are not", () => {
    for (const status of ["held", "cancelled", "expired", "completed"]) assert.equal(canClientCancel({ status, startMs: now + 3_600_000, now }), false, status);
  });
  await test("client cancel: a booking that already started is not", () => {
    assert.equal(canClientCancel({ status: "confirmed", startMs: now - 1, now }), false);
  });

  await test("manage token: 43 URL-safe characters and unique", () => {
    const a = newToken();
    const b = newToken();
    assert.match(a, /^[A-Za-z0-9_-]{43}$/);
    assert.notEqual(a, b);
  });

  console.log(failed === 0 ? "\nAll payment tests passed" : `\n${failed} test(s) failed`);
  process.exit(failed === 0 ? 0 : 1);
}

main();
