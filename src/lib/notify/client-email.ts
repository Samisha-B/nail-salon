// Builds client emails and calendar files. Pure, so it can be unit tested.
export type ClientEmailKind = "confirmed" | "cancelled" | "cancelled_by_salon" | "rescheduled";

export type ClientEmailInfo = {
  bookingId: string;
  name: string;
  startAt: Date;
  endAt: Date;
  services: string;
  totalPaise: number;
  depositPaise: number;
  refundPaise?: number;
  refundOk?: boolean;
  manageUrl?: string;
};

export const SALON_NAME = "Jia's Nailroom";

const rs = (paise: number) => `₹${(paise / 100).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
const when = (d: Date) => d.toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "full", timeStyle: "short" });
export const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

type Parts = { subject: string; title: string; intro: string; details: [string, string][]; notes: string[] };

function refundLine(i: ClientEmailInfo): string {
  if (!i.refundPaise || i.refundPaise <= 0) return "No refund is due.";
  return i.refundOk
    ? `A refund of ${rs(i.refundPaise)} has been sent to your original payment method. It can take a few working days to show in your account.`
    : `Your refund of ${rs(i.refundPaise)} is being processed. If it has not reached you in a few days, please message us.`;
}

function parts(kind: ClientEmailKind, i: ClientEmailInfo): Parts {
  const first = i.name.trim().split(/\s+/)[0] || "there";
  const base: [string, string][] = [["When", when(i.startAt)]];
  if (i.services) base.push(["Services", i.services]);
  const money: [string, string][] = [
    ["Total", rs(i.totalPaise)],
    ["Deposit paid", rs(i.depositPaise)],
    ["Balance due at your appointment", rs(Math.max(0, i.totalPaise - i.depositPaise))],
  ];

  if (kind === "confirmed") {
    return {
      subject: `Your booking is confirmed: ${i.startAt.toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short" })}`,
      title: "Your booking is confirmed",
      intro: `Hi ${first}, thank you. Your deposit is received and your time is booked.`,
      details: [...base, ...money],
      notes: ["A calendar file is attached so you can add this to your phone."],
    };
  }
  if (kind === "rescheduled") {
    return {
      subject: "Your booking has been moved",
      title: "Your booking has a new time",
      intro: `Hi ${first}, your booking has been moved. Your deposit stays with the booking.`,
      details: [...base, ...money],
      notes: ["The attached calendar file has the new time."],
    };
  }
  if (kind === "cancelled_by_salon") {
    return {
      subject: "Your booking has been cancelled",
      title: "We had to cancel your booking",
      intro: `Hi ${first}, we are sorry. We have had to cancel your booking.`,
      details: base,
      notes: [refundLine(i), "Please message us if you would like to book another time."],
    };
  }
  return {
    subject: "Your booking has been cancelled",
    title: "Your booking is cancelled",
    intro: `Hi ${first}, your booking has been cancelled as you asked.`,
    details: base,
    notes: [refundLine(i)],
  };
}

export function buildClientEmail(kind: ClientEmailKind, i: ClientEmailInfo): { subject: string; text: string; html: string } {
  const p = parts(kind, i);
  const link = kind === "confirmed" || kind === "rescheduled" ? i.manageUrl : undefined;

  const text = [
    p.intro,
    "",
    ...p.details.map(([k, v]) => `${k}: ${v}`),
    "",
    ...p.notes,
    ...(link ? ["", `View or cancel your booking: ${link}`, "Please keep this link private."] : []),
    "",
    SALON_NAME,
  ].join("\n");

  const rows = p.details
    .map(([k, v]) => `<tr><td style="padding:6px 12px 6px 0;color:#8a6fa0;vertical-align:top">${esc(k)}</td><td style="padding:6px 0">${esc(v)}</td></tr>`)
    .join("");
  const notes = p.notes.map((n) => `<p style="margin:12px 0;font-size:14px">${esc(n)}</p>`).join("");
  const button = link
    ? `<p style="margin:20px 0 0"><a href="${esc(link)}" style="display:inline-block;background:#4a3560;color:#fff;text-decoration:none;padding:12px 24px;border-radius:999px;font-size:14px">View or cancel your booking</a></p><p style="font-size:12px;color:#8a6fa0">Please keep this link private.</p>`
    : "";
  const html = `<div style="font-family:Georgia,serif;background:#f7f2ee;padding:24px"><div style="max-width:520px;margin:auto;background:#fff;border:1px solid #d9c9a8;border-radius:16px;padding:28px;color:#4a3560"><p style="letter-spacing:.2em;font-size:12px;text-transform:uppercase;color:#8a6fa0;margin:0 0 8px">${esc(SALON_NAME)}</p><h1 style="font-size:22px;margin:0 0 16px">${esc(p.title)}</h1><p style="margin:0 0 16px">${esc(p.intro)}</p><table style="font-size:14px;border-collapse:collapse">${rows}</table>${notes}${button}</div></div>`;
  return { subject: p.subject, text, html };
}

const icsTime = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const icsText = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");

// Calendar file for the booking. A reschedule reuses the same UID with a higher SEQUENCE so calendars update the event.
export function buildIcs(kind: "confirmed" | "rescheduled", i: ClientEmailInfo, now: Date = new Date()): string {
  const summary = `${SALON_NAME}${i.services ? `: ${i.services}` : ""}`;
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Jias Nailroom//Booking//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${i.bookingId}@jiasnailroom`,
    `DTSTAMP:${icsTime(now)}`,
    `SEQUENCE:${kind === "rescheduled" ? 1 : 0}`,
    `DTSTART:${icsTime(i.startAt)}`,
    `DTEND:${icsTime(i.endAt)}`,
    `SUMMARY:${icsText(summary)}`,
    `DESCRIPTION:${icsText(`Balance due at your appointment: ${rs(Math.max(0, i.totalPaise - i.depositPaise))}`)}`,
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}
