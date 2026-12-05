import { createElement, Fragment, type ReactNode } from "react";

/**
 * Thai has no spaces, so the browser guesses word breaks from a dictionary and splits
 * place names and compounds it doesn't know ("หลี / เป๊ะ", "ล่วง / หน้า"). Headings and
 * hero copy run through `keepWords()`, which wraps these terms in `<span class="nobr">`
 * (globals.css) so a line can only break around them.
 *
 * Keep every term short enough to fit one line at 375px in a 36px heading.
 * "Seamless Arrival Guarantee" is deliberately not here: in a hero it is wider than a phone.
 */
export const KEEP_TOGETHER = [
  "ฟร้อนท์รีสอร์ต",
  "รีสอร์ตพาร์ทเนอร์",
  "การรับส่งหน้าโป๊ะ",
  "หน้าโป๊ะ",
  "สนามบิน",
  // "รีสอร์ตบน…" — Chrome's Thai dictionary reads "ตบ" and splits "บ / น", so keep "บน" with the island.
  "บนเกาะหลีเป๊ะ",
  "เกาะหลีเป๊ะ",
  "หลีเป๊ะ",
  "หาดใหญ่",
  "ปากบารา",
  "ล่วงหน้า",
  "อารมณ์ดี",
  "ไปถึงเกาะ",
  "ตกเรือ",
  "รีสอร์ต",
  "รีสอร์ท",
  "สปีดโบ๊ท",
  "เรือหางยาว",
  "เรือยอร์ช",
  "คาตามารัน",
  "พาร์ทเนอร์",
  "ซันไรส์",
  "ซันเซ็ต",
  "ไฟล์ท",
  "SEATOO Host",
  "Koh Lipe",
  "Hat Yai",
  "Pak Bara",
  "อาดัง",
  "Carry-on",
] as const;

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function pattern(extra: readonly string[]) {
  // Longest first so "เกาะหลีเป๊ะ" wins over "หลีเป๊ะ".
  const terms = [...new Set([...extra, ...KEEP_TOGETHER])].filter(Boolean).sort((a, b) => b.length - a.length);
  return new RegExp(`(${terms.map(escape).join("|")})`, "g");
}

/** Split `text` into plain strings and the terms to keep on one line (pure, for tests). */
export function splitKeepWords(text: string, extra: readonly string[] = []): { text: string; keep: boolean }[] {
  // split() with one capture group puts the matched terms at the odd indices.
  return text
    .split(pattern(extra))
    .map((part, i) => ({ text: part, keep: i % 2 === 1 }))
    .filter((p) => p.text !== "");
}

/**
 * Wrap known place names / compounds (plus `extra`, e.g. a resort name) in `.nobr` spans.
 * Server-safe — no hooks — so marketing pages, booking and account components can all use it.
 */
export function keepWords(text: string, extra: readonly string[] = []): ReactNode {
  const parts = splitKeepWords(text, extra);
  if (!parts.some((p) => p.keep)) return text;
  // createElement rather than JSX: also runs under vitest's plain TS transform.
  return parts.map((p, i) =>
    p.keep ? createElement("span", { key: i, className: "nobr" }, p.text) : createElement(Fragment, { key: i }, p.text),
  );
}
