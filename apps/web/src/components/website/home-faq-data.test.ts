import { describe, expect, it } from "vitest";
import { HOME_FAQS } from "./home-faq-data";

/** R-24 (review 2026-12-09): the FAQ only promises what v8.0 runs — 0 staff at the airport, one Host at Pak Bara. */
describe("home FAQ copy (R-24)", () => {
  const all = HOME_FAQS.flatMap((f) => [f.q.th, f.q.en, f.a.th, f.a.en]).join("\n");

  it("no Host at every hand-off, no booking through the resort", () => {
    expect(all).not.toMatch(/every hand-off|each hand-off|ทุกจุดต่อ/);
    expect(all).not.toMatch(/partner resort's confirmation email|อีเมลยืนยันการจองห้องพักจากรีสอร์ตพาร์ทเนอร์|pick the resort/);
  });

  it("'Where do I book' points to /book in both languages", () => {
    const where = HOME_FAQS.find((f) => f.q.en === "Where do I book?")!;
    expect(where.a.en).toContain("/book");
    expect(where.a.th).toContain("/book");
  });

  it("names the Pak Bara Host and WhatsApp updates", () => {
    const first = HOME_FAQS[0];
    expect(first.a.en).toContain("A SEATOO Host welcomes you at Pak Bara pier, and the team updates you on WhatsApp");
    expect(first.a.th).toContain("เจ้าหน้าที่ SEATOO ต้อนรับที่ท่าเรือปากบารา");
  });

  it("W-5: Thai answers have no English words except proper names; the park fee is paid on site", () => {
    for (const f of HOME_FAQS) {
      const latin = `${f.q.th} ${f.a.th}`.match(/[A-Za-z][A-Za-z-]*/g) ?? [];
      expect(latin.filter((w) => !["SEATOO", "WhatsApp", "book"].includes(w))).toEqual([]);
      expect(`${f.q.en} ${f.a.en}`).not.toMatch(/[\u0E01-\u0E3A\u0E40-\u0E5B]/);
    }
    expect(HOME_FAQS[1].a.th).toContain("จ่ายเองที่เกาะ");
  });
});
