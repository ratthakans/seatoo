import { today } from "@seatoo/server/db";
import { getT } from "@/lib/session";
import { SiteShell } from "@/components/shared/shell";
import { PageHero } from "@/components/website/marketing";
import { FlightChecker } from "@/components/booking/flight-checker";
import { GuaranteeNote } from "@/components/booking/guarantee-note";
import { SeaWidget } from "@/components/booking/sea-widget";

export async function generateMetadata() {
  const { t } = await getT();
  return {
    title: t("เช็กเที่ยวบิน", "Flight checker"),
    description: t(
      "เช็กว่าเที่ยวบินที่ลงหาดใหญ่ (HDY) ทันเรือไปเกาะหลีเป๊ะไหม และยังมีที่ว่างหรือไม่",
      "Check whether your flight into Hat Yai (HDY) makes the Koh Lipe boat, and whether seats are left.",
    ),
  };
}

export default async function PlannerPage() {
  const { t } = await getT();
  return (
    <SiteShell>
      <PageHero
        image="/images/dest-koh-lipe.jpg"
        imageAlt={t("หาดบนเกาะหลีเป๊ะ มีเรือหางยาวจอดเรียง", "Longtail boats lined up on a Koh Lipe beach")}
        imageClassName="object-[center_70%]"
        compact
        keep={["เที่ยวบิน", "ต่อเรือ"]}
        kicker={t("เช็กเที่ยวบิน", "Flight checker")}
        title={t("เที่ยวบินของคุณต่อเรือไปหลีเป๊ะทันไหม?", "Does your flight make the Koh Lipe boat?")}
        lead={t(
          "กรอกเที่ยวบินที่ลงหาดใหญ่ (HDY) และวันที่ ดูว่าเข้าเงื่อนไขการันตีไหม และยังมีที่ว่างหรือไม่",
          "Enter your flight into Hat Yai (HDY) and the date. See if the guarantee covers it and whether seats are left.",
        )}
      />
      <div className="mx-auto max-w-2xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
        <SeaWidget />
        <FlightChecker defaultDate={today()} />
        <GuaranteeNote />
      </div>
    </SiteShell>
  );
}
