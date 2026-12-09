import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ID_RETENTION_DAYS } from "@seatoo/server/privacy";
import { LegalContact, companyLines, companyName, type CompanyInfo } from "./legal-company";

const th = (a: string) => a;
const en = (_: string, b: string) => b;

const EMPTY: CompanyInfo = { nameTh: "", nameEn: "", regNo: "", address: "", email: "" };
const FULL: CompanyInfo = {
  nameTh: "บริษัท ทดสอบ จำกัด",
  nameEn: "Test Co., Ltd.",
  regNo: "0105500000000",
  address: "1 Test Road",
  email: "hello@example.com",
};

describe("W5-L company block (docs/legal §4)", () => {
  it("falls back to the brand SEATOO while no registered name is set", () => {
    expect(companyName(EMPTY, "th")).toBe("SEATOO");
    expect(companyName(EMPTY, "en")).toBe("SEATOO");
    expect(companyName(FULL, "th")).toBe(FULL.nameTh);
    expect(companyName(FULL, "en")).toBe(FULL.nameEn);
    expect(companyName({ ...EMPTY, nameEn: "Only EN" }, "th")).toBe("Only EN");
  });

  it("returns only the lines that have a value", () => {
    expect(companyLines(EMPTY, "", th)).toEqual([]);
    expect(companyLines({ ...EMPTY, address: "  " }, "", th)).toEqual([]);
    expect(companyLines(FULL, "11/12345", en).map((l) => l.key)).toEqual(["regNo", "address", "tat", "email"]);
    expect(companyLines({ ...EMPTY, email: "a@b.co" }, "", th).map((l) => l.key)).toEqual(["email"]);
  });

  it("with empty env renders no empty labels (TH + EN) and hours from SUPPORT_HOURS", () => {
    const thHtml = renderToStaticMarkup(<LegalContact t={th} lang="th" title="ติดต่อ" company={EMPTY} tatLicense="" />);
    expect(thHtml).toContain("SEATOO");
    expect(thHtml).not.toMatch(/ทะเบียน|ที่อยู่|ใบอนุญาต|อีเมล|mailto:/);
    expect(thHtml).toContain("ทุกวัน 06:30–21:00 น.");
    const enHtml = renderToStaticMarkup(<LegalContact t={en} lang="en" title="Contact" company={EMPTY} tatLicense="" />);
    expect(enHtml).not.toMatch(/registration|Address|Licence|Email|mailto:/);
    expect(enHtml).toContain("daily 06:30–21:00 (Bangkok time)");
    expect(enHtml).not.toMatch(/[ก-ฺเ-๛]/);
  });

  it("renders every set value with its label", () => {
    const html = renderToStaticMarkup(<LegalContact t={th} lang="th" title="ติดต่อ" company={FULL} tatLicense="11/12345" />);
    for (const v of [FULL.nameTh, FULL.regNo, FULL.address, "11/12345", FULL.email]) expect(html).toContain(v);
    expect(html).toContain("ทะเบียนนิติบุคคลเลขที่");
    expect(html).toContain(`mailto:${FULL.email}`);
  });
});

/** Owner decision 2026-12-09: the legal pages and the ticket say the same thing. */
describe("W5-L legal wording in source", () => {
  const SRC = fileURLToPath(new URL("../..", import.meta.url));
  const read = (f: string) => readFileSync(`${SRC}/${f}`, "utf8");
  const files = [
    "app/(website)/terms/page.tsx",
    "app/(website)/privacy/page.tsx",
    "app/(website)/guarantee/page.tsx",
    "app/(website)/page.tsx",
    "components/booking/guarantee-note.tsx",
    "components/website/home-faq-data.ts",
  ];

  it.each(files)("%s: no old company name, refund time, date-change promise or partner stay", (f) => {
    const text = read(f);
    expect(text).not.toContain("Seatoo Co., Ltd.");
    expect(text).not.toContain("3–5");
    expect(text).not.toContain("เปลี่ยนแปลงวันเดินทาง");
    expect(text).not.toMatch(/change your travel date|ที่พักพาร์ทเนอร์|partner stay|partner hotel|partner rates|ราคาพาร์ทเนอร์/i);
  });

  it("/terms: 48h, start refund in 2 business days, bank 5–10, flights never covered", () => {
    const text = read("app/(website)/terms/page.tsx");
    expect(text).toContain("5–10 วันทำการ");
    expect(text).toContain("5–10 business days");
    expect(text).toContain("REFUND_START_BUSINESS_DAYS");
    expect(text).toContain("ไม่ว่ากรณีใด");
    expect(text).toContain("in any case");
    expect(text).toContain("จัดหาหรือคืนค่าที่พัก 1 คืนใกล้ท่าเรือปากบารา");
    expect(text).toContain("arrange or reimburse one night near Pak Bara pier");
  });

  it("/privacy reads the retention days from the purge cron and lists the processors", () => {
    const text = read("app/(website)/privacy/page.tsx");
    expect(ID_RETENTION_DAYS).toBe(90);
    expect(text).toContain('import { ID_RETENTION_DAYS } from "@seatoo/server/privacy"');
    for (const p of ["Stripe", "Supabase", "Vercel", "Resend", "WhatsApp", "LINE", "AeroDataBox", "PDPC", "สคส."])
      expect(text).toContain(p);
    expect(text).not.toContain("privacy@seatoo.co");
  });
});
