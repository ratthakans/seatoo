import { describe, expect, it } from "vitest";
import { bookingFingerprint, IDEMPOTENCY_STORAGE, idempotencyKeyFor, randomId } from "./idempotency";

function memory() {
  const data = new Map<string, string>();
  return { data, getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) };
}

const body = {
  flightCode: "FD3102",
  date: "2030-01-15",
  returnDate: "2030-01-18",
  contact: { name: "A", phone: "0812345678" },
  passengers: [{ fullName: "A", idNumber: "AB1", nationality: "INTL" }],
  pdpaAccepted: true,
};

describe("Idempotency-Key per booking form (R-23)", () => {
  it("reuses the key for the same body (retry / double tap)", () => {
    const s = memory();
    let n = 0;
    const id = () => `id-${++n}`;
    expect(idempotencyKeyFor(body, s, id)).toBe("id-1");
    expect(idempotencyKeyFor({ ...body }, s, id)).toBe("id-1");
    expect(JSON.parse(s.data.get(IDEMPOTENCY_STORAGE)!).key).toBe("id-1");
  });

  it("gets a new key when flight, date, pax/passengers or contact change", () => {
    const s = memory();
    let n = 0;
    const id = () => `id-${++n}`;
    const first = idempotencyKeyFor(body, s, id);
    const changes = [
      { ...body, flightCode: "DD7102" },
      { ...body, date: "2030-01-16" },
      { ...body, passengers: [...body.passengers, { fullName: "B", idNumber: "AB2", nationality: "TH" }] },
      { ...body, passengers: [{ ...body.passengers[0], idNumber: "AB9" }] },
      { ...body, contact: { ...body.contact, phone: "0899999999" } },
    ];
    const keys = changes.map((c) => idempotencyKeyFor(c, s, id));
    expect(new Set([first, ...keys]).size).toBe(changes.length + 1);
  });

  it("fingerprint ignores key order and undefined fields", () => {
    expect(bookingFingerprint({ a: 1, b: { c: 2, d: undefined } })).toBe(bookingFingerprint({ b: { c: 2 }, a: 1 }));
  });

  it("still returns a key without storage, and random ids differ", () => {
    expect(idempotencyKeyFor(body, null)).toMatch(/^[\w-]{16,}$/);
    expect(randomId()).not.toBe(randomId());
  });
});
