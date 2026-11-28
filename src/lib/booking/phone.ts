// Returns an E.164-style number, or null when the input is not a usable phone number.
export function normalisePhone(input: string): string | null {
  const d = input.replace(/\D/g, "");
  const intl = input.trim().startsWith("+");
  let n: string;
  if (!intl && d.length === 10) n = d;
  else if (!intl && d.length === 11 && d.startsWith("0")) n = d.slice(1);
  else if (d.length === 12 && d.startsWith("91")) n = d.slice(2);
  else if (intl && d.length >= 8 && d.length <= 15) return `+${d}`;
  else return null;
  return /^[6-9]\d{9}$/.test(n) ? `+91${n}` : null;
}
