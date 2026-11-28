// Pure time and slot logic. No database or framework imports, so it can be tested alone.
// India has no daylight saving, so Asia/Kolkata is a fixed UTC+5:30.
export const IST_OFFSET_MIN = 330;
export const MIN = 60_000;

export type Interval = { start: number; end: number };

export function isValidDate(date: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const dt = new Date(Date.UTC(y, mo - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === d;
}

export function istDayStart(date: string): number {
  const [y, m, d] = date.split("-").map(Number);
  return Date.UTC(y, m - 1, d) - IST_OFFSET_MIN * MIN;
}

export const istMinutesToMs = (date: string, minutes: number) => istDayStart(date) + minutes * MIN;

export const istToday = (now: number) => new Date(now + IST_OFFSET_MIN * MIN).toISOString().slice(0, 10);

export function istWeekday(date: string): number {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

export function istClock(ms: number): string {
  const total = Math.floor((((ms + IST_OFFSET_MIN * MIN) % 86_400_000) + 86_400_000) % 86_400_000 / MIN);
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function parseTimeToMinutes(t: string): number {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
}

export const overlaps = (a: Interval, b: Interval) => a.start < b.end && b.start < a.end;

export type SlotInput = {
  date: string;
  open: number | null;
  close: number | null;
  serviceMin: number;
  bufferMin: number;
  busy: Interval[];
  blocked: Interval[];
  now: number;
  stepMin: number;
  leadMin: number;
};

// A slot is free when the work finishes before closing and the occupied block
// (work plus buffer) overlaps no booking and no blocked time. Existing bookings
// already store their buffer inside their end time.
export function generateSlots(i: SlotInput): number[] {
  if (i.open == null || i.close == null || i.close <= i.open) return [];
  if (i.serviceMin <= 0 || i.stepMin <= 0) return [];
  const out: number[] = [];
  const earliest = i.now + i.leadMin * MIN;
  for (let m = i.open; m + i.serviceMin <= i.close; m += i.stepMin) {
    const start = istMinutesToMs(i.date, m);
    if (start < earliest) continue;
    const occupied = { start, end: start + (i.serviceMin + i.bufferMin) * MIN };
    if (i.busy.some((b) => overlaps(occupied, b))) continue;
    if (i.blocked.some((b) => overlaps(occupied, b))) continue;
    out.push(start);
  }
  return out;
}
