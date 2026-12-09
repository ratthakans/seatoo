import Link from "next/link";
import { COMPANY, SUPPORT_PHONE, SUPPORT_WHATSAPP } from "@seatoo/domain/contact";
import { ID_RETENTION_DAYS } from "@seatoo/server/privacy";
import { getT } from "@/lib/session";
import { SiteShell } from "@/components/shared/shell";
import { LegalContact, companyName } from "@/components/website/legal-company";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const { lang, t } = await getT();
  const name = companyName(COMPANY, lang);
  return {
    title: t("นโยบายคุ้มครองข้อมูลส่วนบุคคล", "Privacy policy"),
    description: t(
      `นโยบายคุ้มครองข้อมูลส่วนบุคคลของ ${name} ตาม พ.ร.บ. คุ้มครองข้อมูลส่วนบุคคล พ.ศ. 2562`,
      `${name} privacy policy under Thailand's Personal Data Protection Act B.E. 2562 (PDPA).`,
    ),
  };
}

/** Processors that handle data for us (docs/legal §5.4 — what the system really uses today). */
const PROCESSORS: { name: string; th: string; en: string }[] = [
  { name: "Stripe", th: "ชำระเงิน", en: "payments" },
  { name: "Supabase", th: "ฐานข้อมูล", en: "database" },
  { name: "Vercel", th: "โฮสต์เว็บ", en: "web hosting" },
  { name: "Resend", th: "อีเมล", en: "email" },
  { name: "Meta / WhatsApp", th: "ข้อความถึงคุณ", en: "messages to you" },
  { name: "LINE", th: "แจ้งทีมงาน", en: "alerts to our team" },
  { name: "AeroDataBox", th: "สถานะเที่ยวบิน — ส่งเฉพาะเลขเที่ยวบินและวันที่", en: "flight status — only the flight number and date are sent" },
];

/**
 * W5-L: PDPA policy, 8 sections (owner decision 2026-12-09, docs/legal/DRAFT-terms-privacy-2026-12-09.md §5).
 * Retention for ID numbers reads ID_RETENTION_DAYS from the purge cron so the text can't drift from the code.
 * One language per page: the English is a direct translation of the Thai.
 */
export default async function PrivacyPage() {
  const { lang, t } = await getT();
  const h2 = "text-lg font-bold text-slate-900";
  const sec = "space-y-3 text-sm leading-relaxed text-slate-700";

  const bases = [
    {
      use: t("จัดรถ เรือ ออกตั๋ว และติดต่อคุณระหว่างเดินทาง", "Arranging your van and boat, issuing your ticket and contacting you during the trip"),
      basis: t("สัญญา (มาตรา 24(3))", "Contract (section 24(3))"),
    },
    {
      use: t(
        "ยื่นบัญชีผู้โดยสารต่อกรมเจ้าท่าและอุทยาน และเก็บเอกสารบัญชีและภาษี",
        "Filing passenger manifests with the Marine Department and the national park, and keeping accounting and tax records",
      ),
      basis: t("หน้าที่ตามกฎหมาย (มาตรา 24(6))", "Legal obligation (section 24(6))"),
    },
    {
      use: t("ป้องกันการทุจริตและการเดารหัสจอง", "Preventing fraud and booking-code guessing"),
      basis: t("ประโยชน์โดยชอบด้วยกฎหมาย (มาตรา 24(5))", "Legitimate interest (section 24(5))"),
    },
    {
      use: t("แจ้งคุณเมื่อเกาะใหม่เปิด (ลงชื่อรอ)", "Telling you when a new island opens (waitlist)"),
      basis: t("ความยินยอม ถอนได้ทุกเมื่อ", "Consent, which you can withdraw at any time"),
    },
  ];

  return (
    <SiteShell>
      <div className="mx-auto max-w-3xl space-y-8 px-4 py-12 sm:px-6">
        <div className="border-b border-slate-200 pb-6">
          <p className="text-xs font-bold uppercase tracking-widest text-brand-700">
            {t("พ.ร.บ. คุ้มครองข้อมูลส่วนบุคคล พ.ศ. 2562", "PDPA B.E. 2562")}
          </p>
          <h1 className="mt-2 font-serif text-3xl font-bold text-slate-900 sm:text-4xl">
            {t("นโยบายคุ้มครองข้อมูลส่วนบุคคล", "Privacy policy")}
          </h1>
          <p className="mt-1 text-sm text-slate-500">{companyName(COMPANY, lang)}</p>
        </div>

        <section className={sec}>
          <h2 className={h2}>{t("1. ใครเป็นผู้ควบคุมข้อมูล", "1. Who controls your data")}</h2>
          <p>
            {t(
              `${companyName(COMPANY, "th")} เป็นผู้ควบคุมข้อมูลส่วนบุคคลที่คุณให้ไว้เมื่อจองและเดินทางกับเรา รายละเอียดผู้ให้บริการและช่องทางติดต่ออยู่ท้ายหน้านี้`,
              `${companyName(COMPANY, "en")} is the controller of the personal data you give us when you book and travel with us. Our company details and contacts are at the end of this page.`,
            )}
          </p>
        </section>

        <section className={sec}>
          <h2 className={h2}>{t("2. ข้อมูลที่เราเก็บ", "2. Data we collect")}</h2>
          <ul className="list-disc space-y-2 pl-5">
            <li>
              {t(
                "ตอนจอง: ชื่อ-นามสกุล เบอร์โทร อีเมล (ถ้าให้) เลขเที่ยวบิน วันเดินทาง และรีสอร์ต (ถ้าให้)",
                "When you book: full name, phone number, email (if given), flight number, travel date and resort (if given).",
              )}
            </li>
            <li>
              {t(
                "ผู้โดยสารทุกคน: ชื่อ-นามสกุล เลขบัตรประชาชนหรือหนังสือเดินทาง และสัญชาติ สำหรับบัญชีผู้โดยสารกรมเจ้าท่า",
                "Every passenger: full name, national ID or passport number, and nationality, for the Marine Department passenger manifest.",
              )}
            </li>
            <li>
              {t(
                "ระหว่างเดินทาง: เวลาเช็กอิน (สนามบิน ท่าเรือ หาด) และการกด “เจอคนขับแล้ว” หรือ “หาคนขับไม่เจอ”",
                "During the trip: check-in times (airport, pier, beach) and when you tap “I met the driver” or “I can't find the driver”.",
              )}
            </li>
            <li>
              {t(
                "การชำระเงิน: เราไม่เห็นและไม่เก็บเลขบัตร (Stripe เป็นผู้รับชำระ) เราเก็บแค่สถานะการจ่ายและรหัสอ้างอิง",
                "Payment: we never see or store your card number (Stripe takes the payment). We keep only the payment status and reference.",
              )}
            </li>
            <li>
              {t("บัญชีผู้ใช้ (ถ้าเข้าสู่ระบบ): เบอร์โทรหรืออีเมล ชื่อ และคะแนนสะสม", "Your account (if you sign in): phone or email, name and points.")}
            </li>
          </ul>
        </section>

        <section className={sec}>
          <h2 className={h2}>{t("3. ใช้ทำอะไร และฐานทางกฎหมาย", "3. What we use it for, and the legal basis")}</h2>
          <ul className="list-disc space-y-2 pl-5">
            {bases.map((b) => (
              <li key={b.use}>
                {b.use} — <strong>{b.basis}</strong>
              </li>
            ))}
          </ul>
        </section>

        <section className={sec} data-testid="privacy-sharing">
          <h2 className={h2}>{t("4. ส่งต่อให้ใคร", "4. Who we share it with")}</h2>
          <ul className="list-disc space-y-2 pl-5">
            <li>
              {t(
                "ผู้ให้บริการในทริปของคุณ: คนขับรถตู้ (ชื่อแรกและจำนวนคนเท่านั้น) เจ้าหน้าที่ท่าเรือและผู้ประกอบการเรือ (ชื่อ จำนวนคน และข้อมูลบัญชีผู้โดยสาร) และรีสอร์ตพาร์ทเนอร์ที่คุณพัก (ชื่อและเวลาถึง)",
                "The people running your trip: the van driver (first name and number of passengers only), pier staff and boat operators (names, number of passengers and manifest details), and the partner resort you stay at (name and arrival time).",
              )}
            </li>
            <li>
              {t(
                "หน่วยงานรัฐ: กรมเจ้าท่า และกรมอุทยานแห่งชาติ สัตว์ป่า และพันธุ์พืช ตามที่กฎหมายกำหนด",
                "Government agencies as the law requires: the Marine Department and the Department of National Parks.",
              )}
            </li>
            <li>
              {t("ผู้ให้บริการระบบที่ประมวลผลแทนเรา:", "System providers that process data for us:")}{" "}
              {PROCESSORS.map((p) => `${p.name} (${lang === "en" ? p.en : p.th})`).join(", ")}
            </li>
            <li>{t("เราไม่ขายข้อมูลของคุณ", "We never sell your data.")}</li>
          </ul>
        </section>

        <section className={sec}>
          <h2 className={h2}>{t("5. ส่งข้อมูลไปต่างประเทศ", "5. Transfers outside Thailand")}</h2>
          <p>
            {t(
              "ผู้ให้บริการระบบบางรายเก็บข้อมูลนอกประเทศไทย เช่น สิงคโปร์และสหรัฐอเมริกา เราใช้ผู้ให้บริการที่มีมาตรการคุ้มครองข้อมูลตามมาตรฐานสากล",
              "Some system providers store data outside Thailand, for example in Singapore and the United States. We use providers with data-protection safeguards that follow international standards.",
            )}
          </p>
        </section>

        <section className={sec} data-testid="privacy-retention">
          <h2 className={h2}>{t("6. เก็บนานเท่าไร", "6. How long we keep it")}</h2>
          <ul className="list-disc space-y-2 pl-5">
            <li>
              {t(
                `เลขบัตรประชาชนและหนังสือเดินทาง: ปิดบังภายใน ${ID_RETENTION_DAYS} วันหลังวันเดินทางวันสุดท้าย (เก็บไว้แค่ 4 ตัวท้ายเพื่อช่วยค้นหาการจอง) เว้นแต่หน่วยงานรัฐขอ`,
                `ID and passport numbers: masked within ${ID_RETENTION_DAYS} days after your last travel day (we keep only the last 4 characters to help find your booking), unless a government agency asks for them.`,
              )}
            </li>
            <li>
              {t(
                "ข้อมูลการจองและการชำระเงิน: 5 ปี ตามกฎหมายบัญชีและภาษี",
                "Booking and payment records: 5 years, as accounting and tax law requires.",
              )}
            </li>
            <li>{t("รายชื่อลงชื่อรอ: จนเกาะเปิด หรือจนคุณขอถอน", "Waitlist: until the island opens or you ask to be removed.")}</li>
            <li>{t("บันทึกระบบ (log): 30 วัน", "System logs: 30 days.")}</li>
          </ul>
        </section>

        <section className={sec} data-testid="privacy-cookies">
          <h2 className={h2}>{t("7. คุกกี้และที่เก็บในเครื่อง", "7. Cookies and storage on your device")}</h2>
          <p>
            {t(
              "เราใช้เฉพาะที่จำเป็น: คุกกี้ sid (เข้าสู่ระบบ) คุกกี้ lang (ภาษา) และที่เก็บในเบราว์เซอร์สำหรับตะกร้า กุญแจตั๋ว และตั๋วที่เคยเปิด (เพื่อให้เปิดตั๋วได้ตอนไม่มีเน็ต) เราไม่ใช้คุกกี้โฆษณาหรือคุกกี้ติดตาม",
              "We use only what's needed: the sid cookie (sign-in), the lang cookie (language), and browser storage for your cart, ticket keys and tickets you've opened (so your ticket opens offline). We use no advertising or tracking cookies.",
            )}
          </p>
        </section>

        <section className={sec} data-testid="privacy-rights">
          <h2 className={h2}>{t("8. สิทธิของคุณ", "8. Your rights")}</h2>
          <p>
            {t(
              "คุณขอเข้าถึง รับสำเนา แก้ไข โอนย้าย คัดค้าน ระงับการใช้ หรือถอนความยินยอมได้ทุกเมื่อ และขอลบข้อมูลได้ เว้นแต่ข้อมูลที่เราต้องเก็บตามกฎหมาย (เช่น เอกสารบัญชี) ซึ่งเราจะลบเมื่อพ้นระยะเวลานั้น",
              "You can ask to access, get a copy of, correct, move, object to or restrict the use of your data, or withdraw consent, at any time, and ask us to delete it, except data we must keep by law (such as accounting records), which we delete when that period ends.",
            )}
          </p>
          <p>
            {COMPANY.email ? (
              <>
                {t("ติดต่อทางอีเมล", "Email")}{" "}
                <a href={`mailto:${COMPANY.email}`} className="font-semibold text-brand-700 underline">
                  {COMPANY.email}
                </a>
              </>
            ) : (
              <>
                {t("ติดต่อทาง", "Contact us on")}{" "}
                <a href={SUPPORT_WHATSAPP} target="_blank" rel="noopener noreferrer" className="font-semibold text-brand-700 underline">
                  WhatsApp
                </a>{" "}
                {t("หรือโทร", "or call")}{" "}
                <a href={`tel:${SUPPORT_PHONE}`} className="font-semibold text-brand-700 underline">
                  {SUPPORT_PHONE}
                </a>
              </>
            )}
            {t(
              " เราตอบภายใน 30 วัน ถ้าไม่พอใจ คุณร้องเรียนได้ที่สำนักงานคณะกรรมการคุ้มครองข้อมูลส่วนบุคคล (สคส.)",
              ". We reply within 30 days. You can also complain to the PDPC (Office of the Personal Data Protection Committee).",
            )}
          </p>
        </section>

        <LegalContact t={t} lang={lang} title={t("ผู้ควบคุมข้อมูลและช่องทางติดต่อ", "Data controller and contact")}>
          <p className="mt-1">
            <Link href="/terms" className="font-semibold text-brand-700 underline">
              {t("ดูเงื่อนไขการให้บริการ", "Terms of Service")}
            </Link>
          </p>
        </LegalContact>
      </div>
    </SiteShell>
  );
}
