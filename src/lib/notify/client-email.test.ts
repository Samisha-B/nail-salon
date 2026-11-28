// Run with: npm test (part of the suite)
import { buildClientEmail, buildIcs, type ClientEmailInfo } from "./client-email";

let failed = 0;
function check(name: string, ok: boolean) {
  if (!ok) failed++;
  console.log(`${ok ? "ok  " : "FAIL"} ${name}`);
}

const info: ClientEmailInfo = {
  bookingId: "11111111-2222-3333-4444-555555555555",
  name: "Asha Patel",
  startAt: new Date("2026-11-30T09:30:00.000Z"),
  endAt: new Date("2026-11-30T11:00:00.000Z"),
  services: "Gel polish, Nail art",
  totalPaise: 200000,
  depositPaise: 60000,
  manageUrl: "https://example.com/booking/abc",
};

const c = buildClientEmail("confirmed", info);
check("confirmation greets by first name", c.text.startsWith("Hi Asha,"));
check("confirmation shows deposit and balance", c.text.includes("₹600") && c.text.includes("₹1,400"));
check("confirmation has the private booking link in text and html", c.text.includes(info.manageUrl!) && c.html.includes(info.manageUrl!));
check("confirmation without a link has no link line", !buildClientEmail("confirmed", { ...info, manageUrl: undefined }).text.includes("View or cancel"));

const evil = buildClientEmail("confirmed", { ...info, name: "<script>alert(1)</script>", services: "A & B" });
check("html escapes names and services", !evil.html.includes("<script>") && evil.html.includes("A &amp; B"));

check("client cancel with refund sent says so", buildClientEmail("cancelled", { ...info, refundPaise: 30000, refundOk: true }).text.includes("has been sent"));
check("client cancel with refund not sent says it is processing", buildClientEmail("cancelled", { ...info, refundPaise: 30000, refundOk: false }).text.includes("being processed"));
check("cancel with no refund says no refund is due", buildClientEmail("cancelled", { ...info, refundPaise: 0 }).text.includes("No refund is due"));
check("salon cancellation apologises", buildClientEmail("cancelled_by_salon", { ...info, refundPaise: 60000, refundOk: true }).text.includes("we are sorry"));
check("cancellation emails have no booking link", !buildClientEmail("cancelled", info).text.includes(info.manageUrl!));
check("reschedule email mentions the new calendar file", buildClientEmail("rescheduled", info).text.includes("calendar file"));

const ics = buildIcs("confirmed", info, new Date("2026-11-28T12:00:00.000Z"));
check("ics has UTC start and end", ics.includes("DTSTART:20261130T093000Z") && ics.includes("DTEND:20261130T110000Z"));
check("ics uses CRLF and is a valid calendar wrapper", ics.startsWith("BEGIN:VCALENDAR\r\n") && ics.includes("END:VEVENT\r\nEND:VCALENDAR"));
check("ics escapes commas in the summary", ics.includes("Gel polish\\, Nail art"));
check("reschedule ics keeps the UID and raises SEQUENCE", buildIcs("rescheduled", info).includes(`UID:${info.bookingId}@jiasnailroom`) && buildIcs("rescheduled", info).includes("SEQUENCE:1"));

console.log(failed === 0 ? "\nAll client email tests passed" : `\n${failed} check(s) failed`);
process.exit(failed === 0 ? 0 : 1);
