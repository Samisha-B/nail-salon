// Run with: npm run test:email -- you@example.com
// Sends a sample confirmation (with calendar file) and a cancellation email through Resend.
// Without a verified domain, Resend only delivers to the email address of your own Resend account.
import "dotenv/config";
import { config } from "dotenv";
import { buildClientEmail, buildIcs, type ClientEmailInfo } from "../src/lib/notify/client-email";
import { sendEmail, toBase64 } from "../src/lib/notify/email";

config({ path: ".dev.vars" });

const to = process.argv[2] || process.env.TEST_EMAIL_TO;
if (!to) {
  console.log("Usage: npm run test:email -- you@example.com");
  process.exit(1);
}
if (!process.env.RESEND_API_KEY) {
  console.log("RESEND_API_KEY is not set in .env or .dev.vars");
  process.exit(1);
}

const start = new Date(Date.now() + 3 * 86_400_000);
start.setUTCMinutes(0, 0, 0);
const info: ClientEmailInfo = {
  bookingId: crypto.randomUUID(),
  name: "Test Client",
  startAt: start,
  endAt: new Date(start.getTime() + 90 * 60_000),
  services: "Gel polish, Nail art",
  totalPaise: 200000,
  depositPaise: 60000,
  refundPaise: 30000,
  refundOk: true,
  manageUrl: `${process.env.SITE_URL || "http://localhost:3000"}/booking/sample-token`,
};

async function main() {
  const cfg = { resendKey: process.env.RESEND_API_KEY, fromEmail: process.env.ALERT_FROM_EMAIL };
  const confirmed = buildClientEmail("confirmed", info);
  const a = await sendEmail(cfg, { to: to!, ...confirmed, attachments: [{ filename: "booking.ics", content: toBase64(buildIcs("confirmed", info)) }] });
  console.log(`${a === "sent" ? "PASS" : "FAIL"} confirmation email: ${a}`);
  const cancelled = buildClientEmail("cancelled", info);
  const b = await sendEmail(cfg, { to: to!, ...cancelled });
  console.log(`${b === "sent" ? "PASS" : "FAIL"} cancellation email: ${b}`);
  console.log(a === "sent" && b === "sent" ? "\nBoth sent. Check your inbox and spam, and open the .ics on your phone." : "\nSomething failed. A 403 above means the recipient is not your Resend account email.");
  process.exit(a === "sent" && b === "sent" ? 0 : 1);
}

main();
