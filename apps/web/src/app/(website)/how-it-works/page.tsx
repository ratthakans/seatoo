import { CalendarClock, MapPin, PlaneLanding, ShieldCheck } from "lucide-react";
import { getT } from "@/lib/session";
import { SiteShell } from "@/components/shared/shell";
import { keepWords } from "@/components/website/keep-words";
import { ChatBubble, CtaLink, Kicker, PageHero, PRODUCT, SectionHead } from "@/components/website/marketing";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "How it works",
  description:
    "Hat Yai airport to Koh Lipe with SEATOO: live flight tracking, a SEATOO Host at every hand-off, Arrival Sync to your resort and a confirmed return pickup.",
};

export default async function HowItWorksPage() {
  const { t } = await getT();

  const moments = [
    {
      icon: PlaneLanding,
      kicker: t("ช่วงที่ 1 · สนามบินหาดใหญ่ (Auto-Dispatch Gate 4)", "MOMENT 1 · HAT YAI AIRPORT (GATE 4 AUTO-DISPATCH)"),
      title: t("ส่งข้อมูลคนขับและจุดนัด Gate 4 อัตโนมัติ — ดีเลย์ก็สลับคิวให้ทันที", "Driver, plate & Gate 4 pin via WhatsApp — auto-reassigned on delay"),
      body: t(
        "ระบบติดตามเที่ยวบินแบบเรียลไทม์และส่งชื่อคนขับ ทะเบียนรถ พร้อมปักหมุด Gate 4 ทาง WhatsApp หากไฟล์ทดีเลย์ ระบบสลับคิวรถตู้และแจ้งคุณอัตโนมัติก่อนเครื่องลงจอด",
        "Live flight tracking sends your driver's name, van plate and Gate 4 pin on WhatsApp. If your flight slips, our system reassigns your van and updates you before landing.",
      ),
      chat: {
        from: "SEATOO Auto-Ops",
        time: "08:52",
        text: t(
          "Hi Alex, ไฟล์ท FD3102 ล่าช้า 40 นาที เราสลับคุณไปรถตู้รอบ 11:30 น. เรียบร้อยแล้ว คนขับคุณสมชาย (ทะเบียน กข-1234) รอรับพร้อมป้าย SEATOO ที่ Gate 4 ครับ",
          "Hi Alex, flight FD3102 is delayed 40 mins. We've auto-moved you to the 11:30 van. Driver Somchai (Plate กข-1234) will meet you at Gate 4 with a SEATOO sign.",
        ),
      },
    },
    {
      icon: MapPin,
      kicker: t("ช่วงที่ 2 · ท่าเรือปากบารา (Counter B)", "MOMENT 2 · PAK BARA PIER (COUNTER B)"),
      title: t("SEATOO Pier Host ต้อนรับพร้อมบอร์ดดิ้งพาสที่ออกรอไว้แล้ว", "Your Pier Host welcomes you at Counter B with boarding passes ready"),
      body: t(
        "เมื่อรถตู้ใกล้ถึงท่าเรือ 15 นาที ระบบแจ้งเตือน SEATOO Host ล่วงหน้า เพื่อออกบอร์ดดิ้งพาสและเตรียมผ้าเย็นรอที่ Counter B คุณเดินลงรถแล้วรอขึ้นเรือได้เลย",
        "15 minutes before your van arrives, our system alerts the SEATOO Pier Host so your boarding passes and cold towels are waiting at Counter B.",
      ),
      chat: {
        from: "SEATOO Pier Host",
        time: "12:40",
        text: t(
          "ยินดีต้อนรับสู่ปากบาราครับ มองหา SEATOO Host เสื้อลินินสีกรมท่าที่ Counter B บอร์ดดิ้งพาสและผ้าเย็นพร้อมแล้วครับ",
          "Welcome to Pak Bara! Look for our SEATOO Host in the navy linen shirt at Counter B. Your boarding passes and cold towels are ready.",
        ),
      },
    },
    {
      icon: ShieldCheck,
      kicker: t(
        `ช่วงที่ 3 · โป๊ะหาดพัทยา (${PRODUCT.arrivalSyncMinutes} นาทีก่อนถึง)`,
        `MOMENT 3 · KOH LIPE PONTOON (${PRODUCT.arrivalSyncMinutes} MIN OUT)`,
      ),
      title: t(
        "LINE Arrival Sync แจ้งฟร้อนท์รีสอร์ตอัตโนมัติ + หางยาว Cashless 100%",
        "Auto LINE Arrival Sync to resort + 100% cashless pontoon handover",
      ),
      body: t(
        `ประมาณ ${PRODUCT.arrivalSyncMinutes} นาทีก่อนเรือเทียบท่าโป๊ะ ระบบยิงแจ้งเตือนเข้ากลุ่ม LINE ฟร้อนท์โรงแรมอัตโนมัติ พร้อมรวบค่าเรือหางยาวหน้าโป๊ะ (50฿/คน) จบตั้งแต่หน้าจอง`,
        `About ${PRODUCT.arrivalSyncMinutes} minutes before the pontoon, we automatically notify your resort's LINE front-desk group — and the ฿50 pontoon longtail is already 100% cashless.`,
      ),
      chat: {
        from: t("SEATOO → LINE กลุ่มฟร้อนท์โรงแรม", "SEATOO → Resort LINE group"),
        time: "12:45",
        text: t(
          `[SEATOO Sync] แขกคุณ Alex (Villa 4 · 2 ท่าน) เทียบท่าโป๊ะหาดพัทยาใน ${PRODUCT.arrivalSyncMinutes} นาที (12:45 น.) — พร้อมเตรียม Welcome Drink และเรือรับหน้าหาดครับ`,
          `[SEATOO Sync] Guest Alex (Villa 4 · 2 pax) arriving at Pattaya pontoon in ${PRODUCT.arrivalSyncMinutes} mins (12:45) — ready for welcome drink & beach transfer.`,
        ),
      },
    },
  ];

  return (
    <SiteShell>
      <PageHero
        image="/images/dest-koh-kood.jpg"
        imageAlt={t("ท่าเรือไม้ริมทะเล", "A wooden pier over clear water")}
        imageClassName="object-[center_65%]"
        kicker={t("ทำงานอย่างไร", "HOW IT WORKS")}
        title={t("สามข้อความ แล้วคุณก็ถึงเกาะ", "Three messages, and you're on the island")}
        lead={t(
          "จากสนามบินหาดใหญ่ ผ่านท่าเรือปากบารา ถึงรีสอร์ตบนเกาะหลีเป๊ะ — เราดูแลทุกจุดต่อ และบอกคุณทาง WhatsApp เฉพาะตอนที่สำคัญ",
          "Hat Yai airport, Pak Bara pier, your resort on Koh Lipe — we handle every hand-off and only message you on WhatsApp when it matters.",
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
                `${PRODUCT.returnConfirmHours} ชั่วโมงก่อนเดินทางกลับ เราส่งเวลารับและจุดนัดพบทาง WhatsApp จากนั้นพาคุณจากเกาะหลีเป๊ะ ผ่านปากบารา กลับถึงสนามบินหาดใหญ่ โดยมี SEATOO Host ดูแลทุกจุดต่อเหมือนขาไป`,
                `${PRODUCT.returnConfirmHours} hours before you leave, we send your pickup time and meeting point on WhatsApp. Then we take you from Koh Lipe via Pak Bara back to Hat Yai airport, with a SEATOO Host at each hand-off just like the way in.`,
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
              `รวมทุกอย่าง ยกเว้นค่าธรรมเนียมอุทยานแห่งชาติตะรุเตาที่ชำระหน้างาน (ต่างชาติ ฿${PRODUCT.parkFeeForeignThb} / คนไทย ฿${PRODUCT.parkFeeThaiThb}) จองผ่านลิงก์ SEATOO ในอีเมลยืนยันจากรีสอร์ตพาร์ทเนอร์ของคุณ`,
              `Everything included except the Tarutao National Park fee, paid on site (foreign visitors ฿${PRODUCT.parkFeeForeignThb} / Thai ฿${PRODUCT.parkFeeThaiThb}). Book through the SEATOO link in your partner resort's confirmation email.`,
            )}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <CtaLink href="/guarantee">{t("อ่านการรับประกัน", "Read the guarantee")}</CtaLink>
            <CtaLink href="/for-resorts" variant="ghost">
              {t("สำหรับรีสอร์ต", "For resorts")}
            </CtaLink>
          </div>
        </div>
      </section>
    </SiteShell>
  );
}
