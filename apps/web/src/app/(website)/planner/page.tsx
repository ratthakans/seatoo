import { today } from "@seatoo/server/db";
import { getT } from "@/lib/session";
import { SiteShell } from "@/components/shared/shell";
import { PageHero } from "@/components/website/marketing";
import { FlightChecker } from "@/components/booking/flight-checker";
import { GuaranteeNote } from "@/components/booking/guarantee-note";
import { SeaWidget } from "@/components/booking/sea-widget";

export const metadata = {
  title: "Flight checker",
  description: "Check whether your flight into Hat Yai (HDY) connects to the Koh Lipe boat under the Seamless Arrival Guarantee.",
};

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
          "กรอกเลขเที่ยวบินที่ลงหาดใหญ่ (HDY) และวันที่ เพื่อดูว่าเข้าเงื่อนไข Seamless Arrival Guarantee และยังมีที่ว่างหรือไม่",
          "Enter your flight into Hat Yai (HDY) and the date to see if it's covered by the Seamless Arrival Guarantee and whether seats are left.",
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
