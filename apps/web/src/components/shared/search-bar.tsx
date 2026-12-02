"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Plane, Search, Users } from "lucide-react";
import { DESTINATIONS, FLIGHTS, ORIGINS } from "@seatoo/domain/catalog";
import { addDays } from "@seatoo/domain/engine";
import { LiveFlightItem } from "@seatoo/domain/flights";
import { useCart, useT } from "@/components/shared/providers";
import { Button, Counter, cn } from "@/components/shared/ui";

export function SearchBar({ compact, className }: { compact?: boolean; className?: string }) {
  const router = useRouter();
  const { t, l } = useT();
  const { cart, setCart } = useCart();

  const [from, setFrom] = useState(cart.search.from);
  const [to, setTo] = useState(cart.search.to);
  const [date, setDate] = useState(cart.search.date);
  const [returnDate, setReturnDate] = useState(cart.search.returnDate);
  const [pax, setPax] = useState(cart.search.pax);
  const [flightCode, setFlightCode] = useState(cart.search.flightCode ?? "FD3102");
  const [customTime, setCustomTime] = useState(cart.search.flightTime ?? "08:30");
  const [liveFlights, setLiveFlights] = useState<{ code: string; arrive: string; label: string }[]>([]);
  const [paxOpen, setPaxOpen] = useState(false);

  useEffect(() => {
    fetch("/api/flights?airport=HDY")
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.arrivals) && d.arrivals.length > 0) {
          const mapped = (d.arrivals as LiveFlightItem[])
            .filter((f) => f.revisedTime !== "--:--")
            .slice(0, 14)
            .map((f) => ({
              code: f.number,
              arrive: f.revisedTime,
              label: `${f.number} (${f.counterpartIata}) · ${f.revisedTime}`,
            }));
          if (mapped.length > 0) setLiveFlights(mapped);
        }
      })
      .catch(() => {});
  }, []);

  const flightChoices =
    liveFlights.length > 0
      ? liveFlights
      : FLIGHTS.map((f) => ({ code: f.code, arrive: f.arrive, label: `${f.code} · ${f.arrive}` }));

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const isCustom = flightCode === "CUSTOM";
    const fl = flightChoices.find((f) => f.code === flightCode);
    const arriveTime = isCustom ? customTime : fl?.arrive ?? "08:05";
    const safeReturn = returnDate <= date ? addDays(date, 2) : returnDate;
    setCart((c) => ({
      ...c,
      search: {
        from,
        to,
        date,
        returnDate: safeReturn,
        pax,
        flightCode: from === "hdy" ? (isCustom ? "CUSTOM" : flightCode) : undefined,
        flightTime: from === "hdy" ? arriveTime : undefined,
      },
    }));

    const dest = DESTINATIONS.find((d) => d.slug === to);
    if (dest?.status === "soon") {
      router.push(`/destinations/${to}`);
      return;
    }
    const q = new URLSearchParams({
      from,
      to,
      date,
      returnDate: safeReturn,
      pax: String(pax),
      ...(from === "hdy" ? { flight: isCustom ? "CUSTOM" : flightCode, time: arriveTime } : {}),
    });
    router.push(`/search?${q.toString()}`);
  }

  return (
    <form
      onSubmit={submit}
      className={cn(
        "border border-[#e7e2d8] bg-white/98 backdrop-blur-md transition",
        compact ? "rounded-2xl p-2 shadow-card lg:rounded-full lg:p-1.5" : "rounded-3xl p-2.5 shadow-pill lg:rounded-full lg:p-2",
        className
      )}
    >
      <div className="grid gap-1 sm:grid-cols-2 lg:flex lg:items-center lg:gap-0 lg:divide-x lg:divide-[#e7e2d8]">
        {/* Origin */}
        <div className="rounded-2xl px-4 py-2 transition hover:bg-[#f8f6f1] lg:min-w-[185px] lg:flex-1 lg:rounded-full lg:pl-5">
          <label className="block text-[10px] font-bold uppercase tracking-[0.12em] text-neutral-400">
            {t("ต้นทาง", "From")}
          </label>
          <select
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            className="mt-0.5 w-full bg-transparent text-sm font-semibold text-neutral-900 focus:outline-none"
          >
            {ORIGINS.map((o) => (
              <option key={o.id} value={o.id}>
                {l(o.name)}
              </option>
            ))}
          </select>
        </div>

        {/* Destination */}
        <div className="rounded-2xl px-4 py-2 transition hover:bg-[#f8f6f1] lg:w-[165px] lg:rounded-full">
          <label className="block text-[10px] font-bold uppercase tracking-[0.12em] text-neutral-400">
            {t("ปลายทาง", "Destination")}
          </label>
          <select
            value={to}
            onChange={(e) => setTo(e.target.value)}
            className="mt-0.5 w-full bg-transparent text-sm font-semibold text-neutral-900 focus:outline-none"
          >
            {DESTINATIONS.map((d) => (
              <option key={d.slug} value={d.slug}>
                {l(d.name)} {d.status === "soon" ? `(${t("เร็วๆ นี้", "Soon")})` : ""}
              </option>
            ))}
          </select>
        </div>

        {/* Dates */}
        <div className="grid grid-cols-2 gap-2 rounded-2xl px-4 py-2 transition hover:bg-[#f8f6f1] lg:w-[250px] lg:rounded-full">
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-[0.12em] text-neutral-400">
              {t("ขาไป", "Depart")}
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => {
                setDate(e.target.value);
                if (returnDate <= e.target.value) setReturnDate(addDays(e.target.value, 2));
              }}
              className="mt-0.5 w-full bg-transparent text-xs font-semibold text-neutral-900 focus:outline-none tabular"
            />
          </div>
          <div className="border-l border-[#e7e2d8] pl-2.5">
            <label className="block text-[10px] font-bold uppercase tracking-[0.12em] text-neutral-400">
              {t("ขากลับ", "Return")}
            </label>
            <input
              type="date"
              value={returnDate}
              min={addDays(date, 1)}
              onChange={(e) => setReturnDate(e.target.value)}
              className="mt-0.5 w-full bg-transparent text-xs font-semibold text-neutral-900 focus:outline-none tabular"
            />
          </div>
        </div>

        {/* Flight & Guests */}
        <div className="relative flex items-center justify-between gap-2 rounded-2xl px-4 py-2 transition hover:bg-[#f8f6f1] lg:w-[215px] lg:rounded-full">
          {from === "hdy" ? (
            <div className="min-w-0 flex-1">
              <label className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.12em] text-neutral-400">
                <Plane className="h-3 w-3 text-brand-600" />
                {t("เที่ยวบิน", "Flight")}
              </label>
              <select
                value={flightCode}
                onChange={(e) => setFlightCode(e.target.value)}
                className="mt-0.5 w-full bg-transparent text-xs font-semibold text-neutral-900 focus:outline-none tabular"
              >
                {flightChoices.map((f) => (
                  <option key={`${f.code}-${f.arrive}`} value={f.code}>
                    {f.label}
                  </option>
                ))}
                <option value="CUSTOM">{t("อื่นๆ (ระบุเวลาเอง)", "Other (custom time)")}</option>
              </select>
              {flightCode === "CUSTOM" && (
                <input
                  type="time"
                  value={customTime}
                  onChange={(e) => setCustomTime(e.target.value)}
                  className="mt-1 w-full rounded border border-[#e7e2d8] bg-white px-1.5 py-0.5 text-[11px] font-semibold text-neutral-900 tabular"
                />
              )}
            </div>
          ) : null}

          <button
            type="button"
            onClick={() => setPaxOpen((v) => !v)}
            className="shrink-0 rounded-full border border-[#e7e2d8] bg-white px-2.5 py-1.5 text-xs font-semibold text-neutral-800 hover:border-neutral-400"
          >
            <span className="inline-flex items-center gap-1 tabular">
              <Users className="h-3 w-3 text-neutral-500" />
              {pax} {t("ท่าน", "pax")}
            </span>
          </button>

          {paxOpen && (
            <>
              <div className="fixed inset-0 z-30" onClick={() => setPaxOpen(false)} />
              <div className="absolute right-0 top-full z-40 mt-3 w-64 rounded-2xl border border-[#e7e2d8] bg-white p-4 shadow-pop">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-neutral-900">{t("ผู้โดยสาร", "Travelers")}</p>
                    <p className="text-xs text-neutral-500">{t("ผู้ใหญ่และเด็ก", "Adults & children")}</p>
                  </div>
                  <Counter value={pax} onChange={setPax} min={1} max={12} />
                </div>
                <Button size="sm" block className="mt-4 rounded-full" onClick={() => setPaxOpen(false)}>
                  {t("ตกลง", "Done")}
                </Button>
              </div>
            </>
          )}
        </div>

        {/* Submit CTA */}
        <div className="border-none pt-1 lg:pl-2 lg:pt-0">
          <button
            type="submit"
            className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-coral-500 px-6 text-sm font-semibold text-white shadow-sm transition hover:bg-coral-600 lg:w-auto"
          >
            <Search className="h-4 w-4" />
            <span>{t("ค้นหา", "Search")}</span>
          </button>
        </div>
      </div>
    </form>
  );
}
