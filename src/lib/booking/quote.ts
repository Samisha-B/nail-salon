// Pure server-side pricing. Never trust amounts sent by the browser.
export type QuoteService = {
  pricePaise: number;
  durationMin: number;
  bufferMin: number;
  depositType: "percent" | "fixed";
  depositValue: number; // percent (0-100), or paise when fixed
};
export type QuoteAddOn = { pricePaise: number; durationMin: number };

export type Quote = { totalPaise: number; depositPaise: number; serviceMin: number; bufferMin: number };

export function computeQuote(services: QuoteService[], addOns: QuoteAddOn[], defaultDepositPercent: number): Quote {
  if (services.length === 0) throw new Error("Choose at least one service");
  let total = 0;
  let deposit = 0;
  let duration = 0;
  let buffer = 0;

  for (const s of services) {
    total += s.pricePaise;
    duration += s.durationMin;
    buffer = Math.max(buffer, s.bufferMin);
    const d = s.depositType === "fixed" ? s.depositValue : Math.round((s.pricePaise * s.depositValue) / 100);
    deposit += Math.min(Math.max(d, 0), s.pricePaise);
  }
  for (const a of addOns) {
    total += a.pricePaise;
    duration += a.durationMin;
    deposit += Math.round((a.pricePaise * defaultDepositPercent) / 100);
  }

  return { totalPaise: total, depositPaise: Math.min(deposit, total), serviceMin: duration, bufferMin: buffer };
}
