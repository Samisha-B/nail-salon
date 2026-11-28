// Run with: npm test
import assert from "node:assert/strict";
import { buildAlert, type AlertInfo } from "./message";
import { sendAlert } from "./send";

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

const info: AlertInfo = {
  name: "Priya",
  phone: "+917057045900",
  startAt: new Date(Date.UTC(2026, 11, 2, 4, 30)),
  services: "Gel extensions",
  totalPaise: 90000,
  depositPaise: 27000,
};

type Call = { url: string; init: RequestInit };
function fakeFetch(calls: Call[], status = 200): typeof fetch {
  return (async (url: string | URL | Request, init?: RequestInit) => {
    calls.push({ url: String(url), init: init ?? {} });
    return new Response("{}", { status });
  }) as typeof fetch;
}

async function main() {
  await test("new booking alert has the client, the amounts and a WhatsApp link", () => {
    const a = buildAlert("booking_confirmed", info);
    assert.match(a.subject, /Priya/);
    assert.match(a.text, /\+917057045900/);
    assert.match(a.text, /https:\/\/wa\.me\/917057045900/);
    assert.match(a.text, /₹900/);
    assert.match(a.text, /₹270/);
    assert.match(a.text, /Gel extensions/);
    assert.match(a.text, /2026/);
  });

  await test("cancellation alert says whether the refund was sent", () => {
    const ok = buildAlert("client_cancelled", { ...info, refundPaise: 13500, refundOk: true });
    assert.match(ok.text, /₹135 has been sent/);
    const bad = buildAlert("client_cancelled", { ...info, refundPaise: 13500, refundOk: false });
    assert.match(bad.text, /NOT sent/);
    assert.match(bad.text, /Retry refund/);
    const none = buildAlert("client_cancelled", { ...info, refundPaise: 0 });
    assert.match(none.text, /No refund is due/);
  });

  await test("lost-slot and mismatch alerts are clear", () => {
    assert.match(buildAlert("slot_lost", { ...info, refundOk: true }).text, /refunded automatically/);
    assert.match(buildAlert("slot_lost", { ...info, refundOk: false }).text, /NOT sent/);
    assert.match(buildAlert("amount_mismatch", info).text, /NOT confirmed/);
  });

  await test("sends to Telegram and email when both are set up", async () => {
    const calls: Call[] = [];
    const r = await sendAlert({ telegramToken: "TOKEN", telegramChatId: "123", resendKey: "KEY", ownerEmail: "owner@example.com" }, { subject: "S", text: "T" }, fakeFetch(calls));
    assert.deepEqual(r, { telegram: "sent", email: "sent" });
    assert.equal(calls.length, 2);
    const tg = calls.find((c) => c.url.includes("api.telegram.org"));
    assert.equal(tg?.url, "https://api.telegram.org/botTOKEN/sendMessage");
    assert.equal(JSON.parse(String(tg?.init.body)).chat_id, "123");
    assert.match(JSON.parse(String(tg?.init.body)).text, /S\n\nT/);
    const em = calls.find((c) => c.url.includes("api.resend.com"));
    assert.equal((em?.init.headers as Record<string, string>).Authorization, "Bearer KEY");
    assert.deepEqual(JSON.parse(String(em?.init.body)).to, ["owner@example.com"]);
  });

  await test("channels that are not set up are skipped", async () => {
    const calls: Call[] = [];
    const r = await sendAlert({}, { subject: "S", text: "T" }, fakeFetch(calls));
    assert.deepEqual(r, { telegram: "skipped", email: "skipped" });
    assert.equal(calls.length, 0);
    const half = await sendAlert({ telegramToken: "TOKEN" }, { subject: "S", text: "T" }, fakeFetch(calls));
    assert.equal(half.telegram, "skipped");
  });

  await test("a failing channel never throws and does not block the other", async () => {
    const calls: Call[] = [];
    const flaky = (async (url: string | URL | Request, init?: RequestInit) => {
      calls.push({ url: String(url), init: init ?? {} });
      if (String(url).includes("telegram")) throw new Error("network down");
      return new Response("{}", { status: 200 });
    }) as typeof fetch;
    const r = await sendAlert({ telegramToken: "T", telegramChatId: "1", resendKey: "K", ownerEmail: "o@example.com" }, { subject: "S", text: "T" }, flaky);
    assert.deepEqual(r, { telegram: "failed", email: "sent" });
  });

  await test("an error response counts as failed", async () => {
    const r = await sendAlert({ resendKey: "K", ownerEmail: "o@example.com" }, { subject: "S", text: "T" }, fakeFetch([], 403));
    assert.equal(r.email, "failed");
  });

  console.log(failed === 0 ? "\nAll alert tests passed" : `\n${failed} test(s) failed`);
  process.exit(failed === 0 ? 0 : 1);
}

main();
