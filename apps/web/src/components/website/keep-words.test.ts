import { isValidElement } from "react";
import { describe, expect, it } from "vitest";
import { keepWords, splitKeepWords } from "./keep-words";

const kept = (text: string, extra?: string[]) =>
  splitKeepWords(text, extra)
    .filter((p) => p.keep)
    .map((p) => p.text);

describe("keepWords (D-1)", () => {
  it("keeps Thai place names and compounds whole", () => {
    expect(kept("ถึงหน้าฟร้อนท์รีสอร์ตบนเกาะหลีเป๊ะ")).toEqual(["ฟร้อนท์รีสอร์ต", "บนเกาะหลีเป๊ะ"]);
    expect(kept("แขกมาถึงแบบอารมณ์ดี ฟร้อนท์รู้ล่วงหน้า")).toEqual(["อารมณ์ดี", "ล่วงหน้า"]);
    expect(kept("เครื่องดีเลย์จนตกเรือ เราพาคุณไปถึงเกาะ")).toEqual(["ตกเรือ", "ไปถึงเกาะ"]);
    expect(kept("เรือปากบารา")).toEqual(["ปากบารา"]);
  });

  it("prefers the longest term", () => {
    expect(kept("ไปหลีเป๊ะ หรือ เกาะหลีเป๊ะ")).toEqual(["หลีเป๊ะ", "เกาะหลีเป๊ะ"]);
  });

  it("never loses or reorders text", () => {
    const s = "สนามบินหาดใหญ่ → ปากบารา → เกาะหลีเป๊ะ · Akira Lipe Resort";
    expect(
      splitKeepWords(s, ["Akira Lipe Resort"])
        .map((p) => p.text)
        .join(""),
    ).toBe(s);
    expect(kept(s, ["Akira Lipe Resort"])).toEqual(["สนามบิน", "หาดใหญ่", "ปากบารา", "เกาะหลีเป๊ะ", "Akira Lipe Resort"]);
  });

  it("escapes regex characters in extra terms", () => {
    expect(kept("Stay at Bulow (Casa)", ["Bulow (Casa)"])).toEqual(["Bulow (Casa)"]);
  });

  it("returns the plain string when nothing needs keeping, spans otherwise", () => {
    expect(keepWords("Three steps")).toBe("Three steps");
    const out = keepWords("ไปหลีเป๊ะ");
    expect(Array.isArray(out)).toBe(true);
    const span = (out as unknown[]).find((n) => isValidElement(n) && n.type === "span");
    expect(isValidElement(span) && (span.props as { className: string }).className).toBe("nobr");
  });
});
