/**
 * SEATOO v10.1 Phase 4 — Multi-Currency Display (THB / USD / EUR / SGD / AUD).
 * All Stripe charges settle in THB (Thailand merchant account); foreign currencies are
 * clean indicative conversions so international guests can shop effortlessly.
 */
export type CurrencyCode = "THB" | "USD" | "EUR" | "SGD" | "AUD";

export interface CurrencyMeta {
  code: CurrencyCode;
  symbol: string;
  label: string;
  /** Indicative THB per 1 unit of currency. */
  thbPerUnit: number;
}

export const CURRENCIES: CurrencyMeta[] = [
  { code: "THB", symbol: "฿", label: "THB (฿)", thbPerUnit: 1 },
  { code: "USD", symbol: "$", label: "USD ($)", thbPerUnit: 34.5 },
  { code: "EUR", symbol: "€", label: "EUR (€)", thbPerUnit: 37.5 },
  { code: "SGD", symbol: "S$", label: "SGD (S$)", thbPerUnit: 25.8 },
  { code: "AUD", symbol: "A$", label: "AUD (A$)", thbPerUnit: 22.8 },
];

export function isCurrencyCode(v: unknown): v is CurrencyCode {
  return v === "THB" || v === "USD" || v === "EUR" || v === "SGD" || v === "AUD";
}

export function currencyMeta(code: CurrencyCode): CurrencyMeta {
  return CURRENCIES.find((c) => c.code === code) ?? CURRENCIES[0];
}

export function convertFromThb(amountThb: number, code: CurrencyCode): number {
  const meta = currencyMeta(code);
  if (code === "THB") return Math.round(amountThb);
  return Math.round(amountThb / meta.thbPerUnit);
}

/** Formats a THB amount into the guest's chosen display currency. */
export function formatMoney(amountThb: number, code: CurrencyCode = "THB"): string {
  const safe = Math.max(0, Number.isFinite(amountThb) ? amountThb : 0);
  if (code === "THB") return `฿${Math.round(safe).toLocaleString("en-US")}`;
  const meta = currencyMeta(code);
  const converted = convertFromThb(safe, code);
  return `≈ ${meta.symbol}${converted.toLocaleString("en-US")}`;
}
