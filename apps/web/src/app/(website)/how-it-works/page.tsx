import { CalendarClock, MapPin, PlaneLanding, ShieldCheck } from "lucide-react";
import { label } from "@seatoo/design-tokens";
import { getT } from "@/lib/session";
import { SiteShell } from "@/components/shared/shell";
import { keepWords } from "@/components/website/keep-words";
import { ChatBubble, CtaLink, Kicker, PageHero, PRODUCT, SectionHead } from "@/components/website/marketing";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "How it works",
  description:
    "Hat Yai airport to Koh Lipe with SEATOO: van at Gate 4, Pak Bara Pier Host, longtail to your beach, updates from the SEATOO team on WhatsApp and a confirmed return pickup.",
};

export default async function HowItWorksPage() {
  const { lang, t } = await getT();

  const moments = [
    {
      icon: PlaneLanding,
      kicker: t("ช่วงที่ 1 · สนามบินหาดใหญ่ (Gate 4)", "MOMENT 1 · HAT YAI AIRPORT (GATE 4)"),
      title: t("ชื่อคนขับ ทะเบียนรถ และจุดนัด Gate 4 ทาง WhatsApp", "Driver, plate & Gate 4 meeting point on WhatsApp"),
      body: t(
        "ทีม SEATOO แจ้งชื่อคนขับ ทะเบียนรถ และจุดนัด Gate 4 ให้คุณทาง WhatsApp ถ้าเที่ยวบินเปลี่ยน ทีม SEATOO แจ้งคุณทาง WhatsApp ว่ารถรอบไหนรอรับ",
        "The SEATOO team sends your driver's name, van plate and Gate 4 meeting point on WhatsApp. If your flight changes, the SEATOO team tells you on WhatsApp which van will meet you.",
      ),
      chat: {
        from: "SEATOO",
        time: "08:52",
        text: t(
          "สวัสดีครับคุณ Alex คนขับของคุณคือคุณสมชาย (ทะเบียน กข-1234) รอรับพร้อมป้าย SEATOO ที่ Gate 4 ครับ",
          "Hi Alex, your driver is Somchai (plate กข-1234). He'll meet you at Gate 4 with a SEATOO sign.",
        ),
      },
    },
    {
      icon: MapPin,
      kicker: t("ช่วงที่ 2 · ท่าเรือปากบารา (Counter B)", "MOMENT 2 · PAK BARA PIER (COUNTER B)"),
      title: t("SEATOO Pier Host ต้อนรับพร้อมบอร์ดดิ้งพาสที่ออกรอไว้แล้ว", "Your Pier Host welcomes you at Counter B with boarding passes ready"),
      body: t(
        "SEATOO Host รอที่ Counter B ท่าเรือปากบารา พร้อมบอร์ดดิ้งพาสของคุณ คุณเดินลงรถแล้วรอขึ้นเรือได้เลย",
        "Our SEATOO Pier Host waits at Counter B, Pak Bara pier, with your boarding passes. Step off the van and wait for the boat.",
      ),
      chat: {
        from: "SEATOO Pier Host",
        time: "12:40",
        text: t(
          "ยินดีต้อนรับสู่ปากบาราครับ มองหา SEATOO Host ที่ Counter B บอร์ดดิ้งพาสของคุณพร้อมแล้วครับ",
          "Welcome to Pak Bara! Look for our SEATOO Host at Counter B. Your boarding passes are ready.",
        ),
      },
    },
    {
      icon: ShieldCheck,
      kicker: t("ช่วงที่ 3 · โป๊ะหาดพัทยา เกาะหลีเป๊ะ", "MOMENT 3 · KOH LIPE PONTOON"),
      title: t("ต่อเรือหางยาวหน้าโป๊ะไปหาดที่คุณพัก — รวมในราคาแล้ว", "Pontoon longtail to your beach — already included"),
      body: t(
        "สปีดโบ๊ทเทียบโป๊ะหาดพัทยา แล้วต่อเรือหางยาวไปหาดที่คุณพัก ค่าเรือหางยาวหน้าโป๊ะรวมในราคาจองแล้ว ถ้ามีอะไรเปลี่ยน ทีม SEATOO แจ้งคุณทาง WhatsApp",
        "The speedboat docks at the Pattaya Beach pontoon, then a longtail takes you to your beach. The pontoon longtail is in your booking price. If anything changes, the SEATOO team tells you on WhatsApp.",
      ),
      chat: {
        from: "SEATOO",
        time: "12:45",
        text: t(
          "ใกล้ถึงโป๊ะหาดพัทยาแล้วครับ แจ้งชื่อ SEATOO กับคนเรือหางยาวหน้าโป๊ะ ค่าเรือจ่ายไว้แล้วครับ",
          "Almost at the Pattaya Beach pontoon. Give the longtail crew your SEATOO name — the fare is already paid.",
        ),
      },
    },
  ];

  return (
    <SiteShell>
      <PageHero
        image="/images/hero-lipe.jpg"
        imageAlt={t("เกาะหลีเป๊ะ ทะเลอันดามัน", "Koh Lipe, Andaman Sea")}
        imageClassName="object-[center_65%]"
        kicker={t("ทำงานอย่างไร", "HOW IT WORKS")}
        title={t("สามข้อความ แล้วคุณก็ถึงเกาะ", "Three messages, and you're on the island")}
        lead={t(
          "จากสนามบินหาดใหญ่ ผ่านท่าเรือปากบารา ถึงหาดที่คุณพักบนเกาะหลีเป๊ะ — ทีม SEATOO แจ้งคุณทาง WhatsApp เฉพาะตอนที่สำคัญ",
          "Hat Yai airport, Pak Bara pier, your beach on Koh Lipe — the SEATOO team messages you on WhatsApp only when it matters.",
        )}
      >
        <CtaLink href="/guarantee">{t("การรับประกัน", "The guarantee")}</CtaLink>
      </PageHero>

      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <SectionHead
          kicker={t("ขาไป", "THE WAY IN")}
          title={t("สามช่วงเวลาบน WhatsApp", "The three WhatsApp moments")}
          lead={t(
            "ข้อความด้านล่างเป็นตัวอย่างเพื่อให้เห็นภาพ เวลาจริงขึ้นกับเที่ยวบินและรอบเรือของคุณ",
            "The messages below are illustrative examples; real times depend on your flight and boat.",
          )}
        />

        <ol className="space-y-12">
          {moments.map((m) => {
            const Icon = m.icon;
            return (
              <li key={m.kicker} className="grid gap-6 md:grid-cols-12 md:items-start">
                <div className="space-y-3 md:col-span-7">
                  <div className="flex items-center gap-2 text-[11px] font-bold tracking-[0.14em] text-brand-700">
                    <Icon className="h-4 w-4" />
                    <span>{m.kicker}</span>
                  </div>
                  <h3 className="text-2xl font-bold tracking-tight text-neutral-900">{keepWords(m.title)}</h3>
                  <p className="text-base leading-relaxed text-neutral-600">{m.body}</p>
                </div>
                <div className="md:col-span-5">
                  <ChatBubble from={m.chat.from} time={m.chat.time}>
                    {m.chat.text}
                  </ChatBubble>
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      <section className="border-y border-stone-hairline bg-linen">
        <div className="mx-auto grid max-w-6xl gap-6 px-4 py-16 sm:px-6 md:grid-cols-12 md:items-start">
          <div className="space-y-3 md:col-span-7">
            <div className="flex items-center gap-2 text-[11px] font-bold tracking-[0.14em] text-brand-700">
              <CalendarClock className="h-4 w-4" />
              <span>{t("ขากลับ", "THE WAY BACK")}</span>
            </div>
            <h2 className="text-2xl font-bold tracking-tight text-neutral-900">
              {keepWords(
                t(
                  `ยืนยันเวลารับล่วงหน้า ${PRODUCT.returnConfirmHours} ชั่วโมง`,
                  `Pickup time confirmed ${PRODUCT.returnConfirmHours} hours ahead`,
                ),
              )}
            </h2>
            <p className="text-base leading-relaxed text-neutral-600">
              {t(
                `${PRODUCT.returnConfirmHours} ชั่วโมงก่อนเดินทางกลับ เราส่งเวลารับและจุดนัดพบทาง WhatsApp จากนั้นพาคุณจากเกาะหลีเป๊ะ ผ่านปากบารา (มี SEATOO Pier Host ช่วยประสานจุดต่อรถ) กลับถึงสนามบินหาดใหญ่ตรงเวลา`,
                `${PRODUCT.returnConfirmHours} hours before you leave, we send your pickup time and meeting point on WhatsApp. Then we take you from Koh Lipe via Pak Bara (coordinated by our SEATOO Pier Host) back to Hat Yai airport on schedule.`,
              )}
            </p>
          </div>
          <div className="md:col-span-5">
            <ChatBubble from="SEATOO" time={t("วันก่อนเดินทาง", "Day before")}>
              {t(
                "เวลารับพรุ่งนี้: 09:00 น. ที่จุดนัดพบ [ตามที่แจ้ง] เพื่อขึ้นเรือกลับปากบาราและต่อรถไปสนามบินหาดใหญ่ ตอบ 👍 เพื่อยืนยัน",
                "Your pickup tomorrow: 09:00 at [meeting point] for the boat back to Pak Bara and the van to Hat Yai airport. Reply 👍 to confirm.",
              )}
            </ChatBubble>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="rounded-3xl bg-brand-900 p-8 text-white sm:p-10">
          <Kicker dark>{t("ราคาเดียว", "ONE PRICE")}</Kicker>
          <p className="mt-2 text-2xl font-bold tracking-tight">
            {t(`฿${PRODUCT.priceThb.toLocaleString()} ต่อคน ไป–กลับ`, `฿${PRODUCT.priceThb.toLocaleString()} per person, round trip`)}
          </p>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-white/75">
            {t(
              `รวมทุกอย่าง ยกเว้นค่าธรรมเนียมอุทยานแห่งชาติตะรุเตาที่ชำระหน้างาน (ต่างชาติ ฿${PRODUCT.parkFeeForeignThb} / คนไทย ฿${PRODUCT.parkFeeThaiThb}) จองได้ที่หน้าจองของ SEATOO`,
              `Everything included except the Tarutao National Park fee, paid on site (foreign visitors ฿${PRODUCT.parkFeeForeignThb} / Thai ฿${PRODUCT.parkFeeThaiThb}). Book on the SEATOO booking page.`,
            )}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <CtaLink href="/book">{label("action.book_now", lang)}</CtaLink>
            <CtaLink href="/guarantee" variant="ghost">
              {t("อ่านการรับประกัน", "Read the guarantee")}
            </CtaLink>
            <CtaLink href="/for-resorts" variant="ghost">
              {t("สำหรับรีสอร์ต", "For resorts")}
            </CtaLink>
          </div>
        </div>
      </section>
    </SiteShell>
  );
}
