import { SiteShell } from "@/components/shared/shell";
import { TravelPlanner } from "@/components/client/travel-planner";
import { today } from "@seatoo/server/db";

export const metadata = {
  title: "Time & Tide Calculator — Seatoo",
  description:
    "Calculate exact door-to-beach travel time, airport Hong Move EV taxi duration, speedboat sync, and 24-hour Andaman tide levels.",
};

export default function PlannerPage() {
  return (
    <SiteShell>
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 space-y-8">
        <div className="max-w-3xl space-y-2">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand-700">
            Door-to-Beach Marine Logistics
          </p>
          <h1 className="font-serif text-3xl font-bold tracking-tight text-neutral-900 sm:text-4xl">
            คำนวณเวลาเดินทาง แท็กซี่สนามบิน &amp; น้ำขึ้นน้ำลง
          </h1>
          <p className="text-sm leading-relaxed text-neutral-600">
            คำนวณเวลาต่อเครื่อง-รถแท็กซี่สนามบิน (Hong Move 100% EV)-เช็คอิน Fast-Track-เรือสปีดโบ๊ท และตรวจเช็กระดับน้ำขึ้นน้ำลง 24 ชม.
            เพื่อวางแผนไม่ให้ตกเรือ ตกเครื่อง หรือติดแนวปะการังน้ำตื้นหน้าหาด
          </p>
        </div>

        <TravelPlanner defaultDate={today()} />
      </div>
    </SiteShell>
  );
}
