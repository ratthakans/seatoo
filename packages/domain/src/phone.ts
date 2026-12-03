/**
 * One phone format everywhere (login, bookings, staff accounts):
 * digits only, Thai local numbers in international form — 0812345678, +66 81 234 5678
 * and 66812345678 are all "66812345678".
 */
export function canonicalPhone(phone: string | null | undefined): string {
  const digits = String(phone ?? "").replace(/\D/g, "");
  if (digits.length === 10 && digits.startsWith("0")) return `66${digits.slice(1)}`;
  return digits;
}

/** True when two phone numbers are the same line. Empty numbers never match. */
export function samePhone(a: string | null | undefined, b: string | null | undefined): boolean {
  const x = canonicalPhone(a);
  return x.length >= 9 && x === canonicalPhone(b);
}
