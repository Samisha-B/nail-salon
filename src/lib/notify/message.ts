// Builds the text of owner alerts. Pure, so it can be unit tested.
export type AlertKind = "booking_confirmed" | "client_cancelled" | "slot_lost" | "amount_mismatch";

export type AlertInfo = {
  name: string;
  phone: string;
  startAt: Date;
  services: string;
  totalPaise: number;
  depositPaise: number;
  refundPaise?: number;
  refundOk?: boolean;
};

const rs = (paise: number) => `₹${(paise / 100).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
const when = (d: Date) => d.toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" });
const chat = (phone: string) => `https://wa.me/${phone.replace(/\D/g, "")}`;

export function buildAlert(kind: AlertKind, i: AlertInfo): { subject: string; text: string } {
  const who = `${i.name} (${i.phone})`;
  const details = [`When: ${when(i.startAt)}`, i.services ? `Services: ${i.services}` : "", `Total ${rs(i.totalPaise)}, deposit ${rs(i.depositPaise)}`, `Chat: ${chat(i.phone)}`].filter(Boolean);

  if (kind === "booking_confirmed") {
    return { subject: `New booking: ${i.name}`, text: [`New booking confirmed and deposit paid.`, who, ...details].join("\n") };
  }
  if (kind === "client_cancelled") {
    const refund =
      i.refundPaise && i.refundPaise > 0
        ? i.refundOk
          ? `Refund of ${rs(i.refundPaise)} has been sent.`
          : `Refund of ${rs(i.refundPaise)} was NOT sent yet. Open admin, Bookings, and press Retry refund.`
        : "No refund is due.";
    return { subject: `Booking cancelled by client: ${i.name}`, text: [`A client cancelled their booking.`, who, ...details, refund].join("\n") };
  }
  if (kind === "slot_lost") {
    const refund = i.refundOk ? "The full deposit has been refunded automatically." : "The full refund was NOT sent yet. Open admin, Bookings, and press Retry refund.";
    return { subject: `Payment for a lost time: ${i.name}`, text: [`A client paid after their hold ran out and the time was taken.`, who, ...details, refund].join("\n") };
  }
  return {
    subject: `Payment amount mismatch: ${i.name}`,
    text: [`A payment did not match the booking deposit. The booking was NOT confirmed.`, who, ...details, `Check the payment in the Razorpay dashboard.`].join("\n"),
  };
}
