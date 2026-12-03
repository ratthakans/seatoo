import { today } from "@seatoo/server/db";
import { getT } from "@/lib/session";
import { SiteShell } from "@/components/shared/shell";
import { keepWords } from "@/components/website/keep-words";
import { FlightChecker } from "@/components/booking/flight-checker";
import { GuaranteeNote } from "@/components/booking/guarantee-note";

export const metadata = {
  title: "Flight checker",
  description: "Check whether your flight into Hat Yai (HDY) connects to the Koh Lipe boat under the Seamless Arrival Guarantee.",
};

export default async function PlannerPage() {
  const { t } = await getT();
  return (
    <SiteShell>
      <div className="mx-auto max-w-2xl space-y-6 px-4 py-8 sm:px-6">
        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand-700">{t("เช็กเที่ยวบิน", "Flight checker")}</p>
          <h1 className="font-serif text-3xl font-bold tracking-tight text-neutral-900">
            {keepWords(t("เที่ยวบินของคุณต่อเรือไปหลีเป๊ะทันไหม?", "Does your flight make the Koh Lipe boat?"), ["เที่ยวบิน", "ต่อเรือ"])}
          </h1>
          <p className="text-sm text-neutral-600">
            {t(
              "กรอกเลขเที่ยวบินที่ลงหาดใหญ่ (HDY) และวันที่ เพื่อดูว่าเข้าเงื่อนไข Seamless Arrival Guarantee และยังมีที่ว่างหรือไม่",
              "Enter your flight into Hat Yai (HDY) and the date to see if it's covered by the Seamless Arrival Guarantee and whether seats are left.",
            )}
          </p>
        </div>
        <FlightChecker defaultDate={today()} />
        <GuaranteeNote />
      </div>
    </SiteShell>
  );
}
