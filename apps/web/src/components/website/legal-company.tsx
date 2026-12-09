import { COMPANY, SUPPORT_HOURS, SUPPORT_PHONE, SUPPORT_WHATSAPP, TAT_LICENSE } from "@seatoo/domain/contact";

/**
 * W5-L: company and contact lines for /terms and /privacy (owner decision 2026-12-09, docs/legal §4).
 * Values come from env via `COMPANY` / `TAT_LICENSE` in @seatoo/domain/contact. A line whose value is
 * empty is not rendered at all — never an empty label, a placeholder or a guess. Server-safe: no hooks.
 */

/**
 * Owner decision 2026-12-09 (docs/legal §1): the team starts a refund within this many business days.
 * Copy-only today (no code enforces it); if @seatoo/domain gets a constant for it, import that instead.
 */
export { REFUND_START_BUSINESS_DAYS } from "@seatoo/domain/contact";

type T = (th: string, en: string) => string;
type Lang = "th" | "en";

export interface CompanyInfo {
  nameTh: string;
  nameEn: string;
  regNo: string;
  address: string;
  email: string;
}

/** Registered name in the page language (the other language as a fallback), else the brand "SEATOO". */
export function companyName(c: CompanyInfo, lang: Lang): string {
  const name = lang === "en" ? c.nameEn || c.nameTh : c.nameTh || c.nameEn;
  return name || "SEATOO";
}

export interface CompanyLine {
  key: "regNo" | "address" | "tat" | "email";
  label: string;
  value: string;
}

/** Registration, address, TAT licence and email lines — only the ones that have a real value. */
export function companyLines(c: CompanyInfo, tatLicense: string, t: T): CompanyLine[] {
  const lines: CompanyLine[] = [
    { key: "regNo", label: t("ทะเบียนนิติบุคคลเลขที่", "Company registration no."), value: c.regNo },
    { key: "address", label: t("ที่อยู่", "Address"), value: c.address },
    { key: "tat", label: t("ใบอนุญาตประกอบธุรกิจนำเที่ยว เลขที่", "Tourism Business Licence no."), value: tatLicense },
    { key: "email", label: t("อีเมล", "Email"), value: c.email },
  ];
  return lines.filter((l) => l.value.trim() !== "");
}

/** The contact box at the bottom of /terms and /privacy. `company` / `tatLicense` are injectable for tests. */
export function LegalContact({
  t,
  lang,
  title,
  company = COMPANY,
  tatLicense = TAT_LICENSE,
  children,
}: {
  t: T;
  lang: Lang;
  title: string;
  company?: CompanyInfo;
  tatLicense?: string;
  children?: React.ReactNode;
}) {
  const lines = companyLines(company, tatLicense, t);
  return (
    <section data-testid="legal-contact" className="rounded-2xl border border-slate-200 bg-slate-50 p-5 text-sm text-slate-700">
      <p className="font-semibold text-slate-900">{title}</p>
      <p className="mt-1" data-testid="legal-company-name">
        {companyName(company, lang)}
      </p>
      {lines.map((l) => (
        <p key={l.key} className="mt-1" data-testid={`legal-${l.key}`}>
          {l.label}{" "}
          {l.key === "email" ? (
            <a href={`mailto:${l.value}`} className="font-semibold text-brand-700 underline">
              {l.value}
            </a>
          ) : (
            l.value
          )}
        </p>
      ))}
      <p className="mt-1">
        {t("โทร", "Phone")}{" "}
        <a href={`tel:${SUPPORT_PHONE}`} className="font-semibold text-brand-700 underline">
          {SUPPORT_PHONE}
        </a>{" "}
        ({lang === "en" ? SUPPORT_HOURS.en : SUPPORT_HOURS.th}) ·{" "}
        <a href={SUPPORT_WHATSAPP} target="_blank" rel="noopener noreferrer" className="font-semibold text-brand-700 underline">
          WhatsApp
        </a>
      </p>
      {children}
    </section>
  );
}
