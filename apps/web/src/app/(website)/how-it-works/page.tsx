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
      kicker: t("ช่วงที่ 1 · ก่อนลงจอด", "MOMENT 1 · BEFORE YOU LAND"),
      title: t("เที่ยวบินดีเลย์? เราเลื่อนรอบให้ก่อนคุณรู้ตัว", "Flight delayed? We rebook before you ask"),
      body: t(
        "เราติดตามเที่ยวบินของคุณแบบสด ถ้าเห็นว่าล่าช้าจนไม่ทันเรือรอบที่จอง เราจัดรถ–เรือรอบใหม่ให้เลย แล้วส่งข้อความบอกคุณทาง WhatsApp ไม่ต้องโทรหาใคร",
        "We track your flight live. If a delay means you won't make the boat you booked, we move you to a new van and boat ourselves and message you on WhatsApp — no calls to make.",
      ),
      chat: {
        from: "SEATOO",
        time: "08:52",
        text: t(
          "เที่ยวบินของคุณล่าช้าประมาณ 50 นาที เราย้ายคุณไปรถ–เรือรอบถัดไปเรียบร้อยแล้ว ไม่มีค่าใช้จ่ายเพิ่ม Host จะรอที่ขาเข้าเหมือนเดิม",
          "Your flight is running about 50 min late. We've already moved you to the next van and boat — no extra cost. Your Host will still be waiting in arrivals.",
        ),
      },
    },
    {
      icon: MapPin,
      kicker: t("ช่วงที่ 2 · ท่าเรือปากบารา", "MOMENT 2 · PAK BARA PIER"),
      title: t("Host ต้อนรับคุณที่ท่าเรือ", "Your Host welcomes you at Pak Bara"),
      body: t(
        "เมื่อถึงปากบารา SEATOO Host รอรับ จัดการเช็กอินเรือและกระเป๋าให้ คุณแค่นั่งพักจนถึงเวลาขึ้นเรือ",
        "When the van reaches Pak Bara, a SEATOO Host meets you, handles boat check-in and your bags, and lets you know when it's time to board.",
      ),
      chat: {
        from: "SEATOO Host",
        time: "12:40",
        text: t(
          "ยินดีต้อนรับสู่ปากบาราครับ ผมรออยู่ที่จุดรับรถตู้ เสื้อสีฟ้า เช็กอินเรือให้เรียบร้อยแล้ว",
          "Welcome to Pak Bara! I'm at the van drop-off in the blue shirt. Your boat check-in is done.",
        ),
      },
    },
    {
      icon: ShieldCheck,
      kicker: t(`ช่วงที่ 3 · ${PRODUCT.arrivalSyncMinutes} นาทีก่อนถึง`, `MOMENT 3 · ${PRODUCT.arrivalSyncMinutes} MIN OUT`),
      title: t("Arrival Sync แจ้งรีสอร์ตของคุณ", "Arrival Sync pings your resort"),
      body: t(
        `ประมาณ ${PRODUCT.arrivalSyncMinutes} นาทีก่อนถึงรีสอร์ต เราแจ้งฟร้อนท์แบบเรียลไทม์ ทีมรีสอร์ตจึงพร้อมต้อนรับตอนคุณเดินเข้ามา`,
        `About ${PRODUCT.arrivalSyncMinutes} minutes before you reach your resort, we alert the front desk in real time so the team is ready when you walk in.`,
      ),
      chat: {
        from: t("SEATOO → ฟร้อนท์รีสอร์ต", "SEATOO → resort front desk"),
        time: "15:05",
        text: t(
          `แขก 2 ท่าน (คุณ A.) จะถึงรีสอร์ตในอีกประมาณ ${PRODUCT.arrivalSyncMinutes} นาที`,
          `2 guests (Ms. A.) arriving at your resort in about ${PRODUCT.arrivalSyncMinutes} minutes.`,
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
