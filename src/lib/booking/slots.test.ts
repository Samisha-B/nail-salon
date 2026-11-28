// Run with: npm test
import assert from "node:assert/strict";
import { MIN, generateSlots, isValidDate, istClock, istDayStart, istMinutesToMs, istToday, istWeekday, type Interval } from "./slots";
import { computeQuote } from "./quote";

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

const D = "2026-12-01"; // Tuesday
const t = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return istMinutesToMs(D, h * 60 + m);
};
const iv = (a: string, b: string): Interval => ({ start: t(a), end: t(b) });
const base = {
  date: D,
  open: 600,
  close: 1140,
  serviceMin: 60,
  bufferMin: 10,
  busy: [] as Interval[],
  blocked: [] as Interval[],
  now: istMinutesToMs("2026-11-28", 600),
  stepMin: 30,
  leadMin: 60,
};
const clocks = (xs: number[]) => xs.map(istClock);

test("IST midnight is 18:30 UTC the day before", () => {
  assert.equal(istDayStart("2026-12-01"), Date.UTC(2026, 10, 30, 18, 30));
});

test("weekday is computed for the IST date", () => {
  assert.equal(istWeekday("2026-12-01"), 2);
  assert.equal(istWeekday("2026-11-29"), 0);
});

test("IST today flips at 18:30 UTC", () => {
  assert.equal(istToday(Date.UTC(2026, 10, 28, 18, 29)), "2026-11-28");
  assert.equal(istToday(Date.UTC(2026, 10, 28, 18, 31)), "2026-11-29");
});

test("date validation rejects impossible dates", () => {
  assert.equal(isValidDate("2026-11-28"), true);
  assert.equal(isValidDate("2026-02-30"), false);
  assert.equal(isValidDate("28-11-2026"), false);
  assert.equal(isValidDate(""), false);
});

test("full day: first 10:00, last 18:00, 17 slots", () => {
  const s = clocks(generateSlots(base));
  assert.equal(s[0], "10:00");
  assert.equal(s[s.length - 1], "18:00");
  assert.equal(s.length, 17);
});

test("existing booking with buffer blocks overlapping slots", () => {
  const s = clocks(generateSlots({ ...base, busy: [iv("13:00", "14:10")] }));
  assert.ok(s.includes("11:30"));
  for (const x of ["12:00", "12:30", "13:00", "13:30", "14:00"]) assert.ok(!s.includes(x), x);
  assert.ok(s.includes("14:30"));
});

test("back to back is allowed when there is no buffer", () => {
  const s = clocks(generateSlots({ ...base, bufferMin: 0, busy: [iv("13:00", "14:00")] }));
  assert.ok(s.includes("12:00"));
  assert.ok(s.includes("14:00"));
  assert.ok(!s.includes("12:30"));
});

test("partial blocked time removes overlapping slots", () => {
  const s = clocks(generateSlots({ ...base, blocked: [iv("15:00", "16:00")] }));
  assert.ok(s.includes("13:30"));
  assert.ok(!s.includes("14:00"));
  assert.ok(!s.includes("15:30"));
  assert.ok(s.includes("16:00"));
});

test("lead time hides slots that start too soon", () => {
  const s = clocks(generateSlots({ ...base, now: t("10:20") }));
  assert.equal(s[0], "11:30");
});

test("no slots once the day is over", () => {
  assert.deepEqual(generateSlots({ ...base, now: t("20:00") }), []);
});

test("closed day gives no slots", () => {
  assert.deepEqual(generateSlots({ ...base, open: null, close: null }), []);
});

test("service longer than opening hours gives no slots", () => {
  assert.deepEqual(generateSlots({ ...base, serviceMin: 600 }), []);
});

test("buffer may run past closing but the work may not", () => {
  const s = clocks(generateSlots(base));
  assert.ok(s.includes("18:00"));
  const long = clocks(generateSlots({ ...base, serviceMin: 90 }));
  assert.equal(long[long.length - 1], "17:30");
});

test("a 15 minute step gives more slots", () => {
  assert.ok(generateSlots({ ...base, stepMin: 15 }).length > generateSlots(base).length);
});

test("MIN constant is one minute in ms", () => {
  assert.equal(MIN, 60000);
});

const svc = { pricePaise: 80000, durationMin: 60, bufferMin: 10, depositType: "percent" as const, depositValue: 30 };

test("quote: percent deposit", () => {
  const q = computeQuote([svc], [], 30);
  assert.deepEqual(q, { totalPaise: 80000, depositPaise: 24000, serviceMin: 60, bufferMin: 10 });
});

test("quote: fixed deposit is capped at the price", () => {
  const q = computeQuote([{ ...svc, pricePaise: 15000, depositType: "fixed", depositValue: 20000 }], [], 30);
  assert.equal(q.depositPaise, 15000);
});

test("quote: add-ons use the default deposit percent and add time", () => {
  const q = computeQuote([svc], [{ pricePaise: 20000, durationMin: 15 }], 30);
  assert.deepEqual(q, { totalPaise: 100000, depositPaise: 30000, serviceMin: 75, bufferMin: 10 });
});

test("quote: several services sum and use the largest buffer", () => {
  const q = computeQuote([svc, { ...svc, pricePaise: 50000, bufferMin: 20, durationMin: 30 }], [], 30);
  assert.equal(q.totalPaise, 130000);
  assert.equal(q.depositPaise, 39000);
  assert.equal(q.serviceMin, 90);
  assert.equal(q.bufferMin, 20);
});

test("quote: needs at least one service", () => {
  assert.throws(() => computeQuote([], [], 30));
});

console.log(failed === 0 ? "\nAll tests passed" : `\n${failed} test(s) failed`);
process.exit(failed === 0 ? 0 : 1);
