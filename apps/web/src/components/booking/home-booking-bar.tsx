"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, CalendarDays, Hotel, Plane, Users } from "lucide-react";
import { label } from "@seatoo/design-tokens";
import { CONCIERGE, guestTotal } from "@seatoo/domain/concierge";
import { thb } from "@seatoo/domain/format";
import { useT } from "@/components/shared/providers";
import { cn } from "@/components/shared/ui";
import { bookingBarHref, DIRECT_RESORT_VALUE, PARTNER_RESORTS } from "./resort-links";

/**
 * W-5: the v3-style booking bar in the home hero. Resort + flight + landing date + travellers → `/r/<resort>`,
 * where the API checks the flight and takes the booking. A white card on phones, one pill row from `lg`.
 * No eligibility or pricing rules here: the total comes from `guestTotal()`.
 */
export function HomeBookingBar({ minDate, className }: { minDate: string; className?: string }) {
  const router = useRouter();
  const { t, l, lang } = useT();
  const [resort, setResort] = useState("");
  const [flight, setFlight] = useState("");
  const [date, setDate] = useState("");
  const [pax, setPax] = useState(2);
  const total = guestTotal(pax).total;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const href = bookingBarHref({ resort, flight, date, pax });
    if (href) router.push(href);
  }

  return (
    <form
      onSubmit={submit}
      aria-label={t("จองรถ–เรือไปเกาะหลีเป๊ะ", "Book your transfer to Koh Lipe")}
      className={cn("rounded-3xl border border-stone-hairline bg-white p-2.5 shadow-pill lg:rounded-full lg:p-2", className)}
    >
      <div className="grid gap-1 sm:grid-cols-2 lg:flex lg:items-center lg:gap-0">
        <BarField
          icon={Hotel}
          htmlFor="bar-resort"
          label={t("รีสอร์ตที่คุณพัก", "Your resort")}
          className="sm:col-span-2 lg:min-w-0 lg:flex-[1.5]"
        >
          <select
            id="bar-resort"
            name="resort"
            required
            value={resort}
            onChange={(e) => setResort(e.target.value)}
            className={cn(
              "mt-0.5 w-full truncate bg-transparent text-sm font-semibold focus:outline-none",
              resort ? "text-neutral-900" : "text-neutral-400",
            )}
          >
            <option value="" disabled>
              {t("เลือกรีสอร์ตบนเกาะหลีเป๊ะ", "Pick your Koh Lipe resort")}
            </option>
            {PARTNER_RESORTS.map((r) => (
              <option key={r.slug} value={r.slug}>
                {r.name} · {l(r.beach)}
              </option>
            ))}
            <option value={DIRECT_RESORT_VALUE}>{t("ที่พักอื่นบนเกาะหลีเป๊ะ (จองตรงกับ SEATOO)", "Other Koh Lipe stay (book direct)")}</option>
          </select>
        </BarField>

        <BarField icon={Plane} htmlFor="bar-flight" label={t("เที่ยวบินขาเข้า HDY", "Flight into HDY")} divided className="lg:w-[160px]">
          <input
            id="bar-flight"
            name="flight"
            value={flight}
            onChange={(e) => setFlight(e.target.value.toUpperCase())}
            placeholder="FD3102"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            maxLength={10}
            className="mt-0.5 w-full bg-transparent text-sm font-semibold uppercase text-neutral-900 tabular placeholder:font-medium placeholder:normal-case placeholder:text-neutral-400 focus:outline-none"
          />
        </BarField>

        <BarField icon={CalendarDays} htmlFor="bar-date" label={t("วันที่ลงจอด", "Landing date")} divided className="lg:w-[170px]">
          <input
            id="bar-date"
            name="date"
            type="date"
            min={minDate}
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className={cn(
              "mt-0.5 w-full bg-transparent text-sm font-semibold tabular focus:outline-none",
              date ? "text-neutral-900" : "text-neutral-400",
            )}
          />
        </BarField>

        <BarField icon={Users} htmlFor="bar-pax" label={t("ผู้เดินทาง", "Travellers")} divided className="lg:w-[170px]">
          <select
            id="bar-pax"
            name="pax"
            value={pax}
            onChange={(e) => setPax(Number(e.target.value))}
            className="mt-0.5 w-full bg-transparent text-sm font-semibold text-neutral-900 tabular focus:outline-none"
          >
            {Array.from({ length: CONCIERGE.maxPaxPerBooking }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>
                {t(`${n} ท่าน`, n === 1 ? "1 person" : `${n} people`)}
              </option>
            ))}
          </select>
          <span className="block text-[11px] font-medium text-neutral-500 tabular">
            {t(`รวม ${thb(total)} ไป–กลับ`, `${thb(total)} round trip`)}
          </span>
        </BarField>

        <div className="pt-1 sm:col-span-2 lg:pl-2 lg:pt-0">
          <button
            type="submit"
            className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-coral-500 px-7 text-sm font-semibold text-white shadow-sm transition hover:bg-coral-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral-500 focus-visible:ring-offset-2 lg:w-auto"
          >
            <span>{label("action.book_now", lang)}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </form>
  );
}

function BarField({
  icon: Icon,
  htmlFor,
  label: text,
  divided,
  className,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  htmlFor: string;
  label: string;
  divided?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "relative rounded-2xl px-4 py-2 transition focus-within:bg-linen hover:bg-linen lg:px-5",
        divided &&
          "lg:before:pointer-events-none lg:before:absolute lg:before:inset-y-2.5 lg:before:left-0 lg:before:w-px lg:before:bg-stone-hairline",
        className,
      )}
    >
      <label htmlFor={htmlFor} className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.12em] text-neutral-500">
        <Icon className="h-3 w-3 text-brand-600" />
        {text}
      </label>
      {children}
    </div>
  );
}
