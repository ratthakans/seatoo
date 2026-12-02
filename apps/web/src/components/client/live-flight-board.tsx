"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  PlaneLanding,
  PlaneTakeoff,
  Radio,
  RefreshCw,
  Search,
  Ship,
  Zap,
} from "lucide-react";
import {
  AirportScheduleResponse,
  GATEWAY_AIRPORTS,
  GatewayAirportCode,
} from "@seatoo/domain/flights";
import { toMin } from "@seatoo/domain/engine";
import { useT } from "@/components/shared/providers";
import { Badge, Button, Card, Input, Segmented, Skeleton, cn } from "@/components/shared/ui";

const HDY_BOAT_SLOTS = ["09:30", "11:30", "13:30", "15:30"];

function nextHdyBoat(arriveHHMM: string): string | null {
  if (!arriveHHMM.includes(":")) return null;
  const readyAtPier = toMin(arriveHHMM) + 130; // 25m baggage + 105m Hong Move EV
  return HDY_BOAT_SLOTS.find((s) => toMin(s) >= readyAtPier + 20) ?? null;
}

export function LiveFlightBoard({ initialData }: { initialData: AirportScheduleResponse }) {
  const { t, l } = useT();
  const [airport, setAirport] = useState<GatewayAirportCode>(initialData.airport.code);
  const [direction, setDirection] = useState<"arrival" | "departure">("arrival");
  const [data, setData] = useState<AirportScheduleResponse>(initialData);
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState("");

  async function load(code: GatewayAirportCode, force = false) {
    setLoading(true);
    try {
      const res = await fetch(`/api/flights?airport=${code}${force ? "&refresh=1" : ""}`);
      if (res.ok) {
        const json = (await res.json()) as AirportScheduleResponse;
        setData(json);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (airport !== data.airport.code) {
      load(airport);
    }
  }, [airport]); // eslint-disable-line react-hooks/exhaustive-deps

  const rows = useMemo(() => {
    const list = direction === "arrival" ? data.arrivals : data.departures;
    if (!query.trim()) return list;
    const q = query.toLowerCase();
    return list.filter(
      (f) =>
        f.number.toLowerCase().includes(q) ||
        f.airline.toLowerCase().includes(q) ||
        f.counterpartIata.toLowerCase().includes(q) ||
        f.counterpartCity.toLowerCase().includes(q)
    );
  }, [data, direction, query]);

  const activeMeta = GATEWAY_AIRPORTS.find((a) => a.code === airport) ?? GATEWAY_AIRPORTS[0];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#e7e2d8] pb-6 md:flex-row md:items-end">
        <div>
          <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-brand-700">
            <Radio className="h-3.5 w-3.5 text-emerald-600" />
            <span>LIVE FLIGHT & BOAT SYNC BOARD · SOUTHERN THAILAND</span>
          </div>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-neutral-900">
            {t("ตารางเที่ยวบินสด 6 สนามบินประตูสู่เกาะใต้", "Live Southern Thailand Island Gateway Flights")}
          </h1>
          <p className="mt-1 text-sm text-neutral-600">
            {t(
              "เช็กเวลาเครื่องลงจริงแบบ Real-time ทั้งหาดใหญ่ ภูเก็ต สมุย สุราษฎร์ฯ ตรัง และกระบี่ พร้อมจับคู่รอบรถ–เรืออัตโนมัติ",
              "Real-time arrivals & departures across Hat Yai, Phuket, Samui, Surat Thani, Trang and Krabi — synced to island boat connections."
            )}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Badge tone={data.source === "aerodatabox-live" ? "success" : "neutral"} dot>
            {data.source === "aerodatabox-live"
              ? t("ข้อมูลสด AeroDataBox", "Live AeroDataBox Feed")
              : t("ตารางมาตรฐาน", "Standard Schedule")}
          </Badge>
          <Button size="sm" variant="outline" loading={loading} onClick={() => load(airport, true)}>
            <RefreshCw className="h-3.5 w-3.5" />
            {t("รีเฟรช", "Refresh")}
          </Button>
        </div>
      </div>

      {/* 6 Southern Thailand Airport Pills */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
        {GATEWAY_AIRPORTS.map((ap) => {
          const active = ap.code === airport;
          return (
            <button
              key={ap.code}
              type="button"
              onClick={() => setAirport(ap.code)}
              className={cn(
                "rounded-2xl border p-3.5 text-left transition",
                active
                  ? "border-brand-800 bg-brand-900 text-white shadow-sm"
                  : "border-[#e7e2d8] bg-white text-neutral-900 hover:border-neutral-300 hover:bg-[#f8f6f1]"
              )}
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-base font-extrabold">{ap.code}</span>
                {ap.liveBooking && (
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.5 text-[10px] font-bold",
                      active ? "bg-emerald-400/20 text-emerald-200" : "bg-emerald-50 text-emerald-700"
                    )}
                  >
                    {t("จองได้", "Live")}
                  </span>
                )}
              </div>
              <p className={cn("mt-1 text-xs font-semibold", active ? "text-white" : "text-neutral-900")}>
                {l(ap.name)}
              </p>
              <p className={cn("mt-0.5 truncate text-[11px]", active ? "text-brand-200" : "text-neutral-500")}>
                → {l(ap.islands)}
              </p>
            </button>
          );
        })}
      </div>

      {/* Active Airport Info Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e7e2d8] bg-[#f8f6f1] px-5 py-3.5 text-xs">
        <div className="flex flex-wrap items-center gap-4 text-neutral-700">
          <span className="font-bold text-neutral-900">
            {activeMeta.code} · {l(activeMeta.name)}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Ship className="h-3.5 w-3.5 text-brand-700" />
            {l(activeMeta.pier)} → {l(activeMeta.islands)}
          </span>
          <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-800">
            <Zap className="h-3.5 w-3.5 text-emerald-600" />
            {l(activeMeta.transferNote)}
          </span>
        </div>
        <span className="text-neutral-500 tabular">
          {t(`พบ ${rows.length} เที่ยวบินในช่วง 12 ชม.นี้`, `${rows.length} flights in next 12 hrs`)}
        </span>
      </div>

      {/* Controls: Arrivals / Departures + Search */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <Segmented
          value={direction}
          onChange={setDirection}
          options={[
            {
              value: "arrival",
              label: (
                <span className="inline-flex items-center gap-1.5">
                  <PlaneLanding className="h-4 w-4" />
                  {t(`ขาเข้า ${airport} (${data.arrivals.length})`, `Arrivals (${data.arrivals.length})`)}
                </span>
              ),
            },
            {
              value: "departure",
              label: (
                <span className="inline-flex items-center gap-1.5">
                  <PlaneTakeoff className="h-4 w-4" />
                  {t(`ขาออก ${airport} (${data.departures.length})`, `Departures (${data.departures.length})`)}
                </span>
              ),
            },
          ]}
        />

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-neutral-400" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("ค้นหาเลขไฟล์ท, สายการบิน, DMK/BKK", "Filter flight, airline, city...")}
            className="rounded-full pl-10"
          />
        </div>
      </div>

      {/* Flight Table */}
      <Card className="overflow-x-auto">
        {loading ? (
          <div className="space-y-3 p-6">
            {[1, 2, 3, 4, 5].map((i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : rows.length === 0 ? (
          <div className="p-10 text-center text-sm text-neutral-500">
            {t("ไม่พบเที่ยวบินในช่วงเวลานี้", "No flights found for this window")}
          </div>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-neutral-200 bg-neutral-50 text-[11px] font-bold uppercase tracking-wider text-neutral-500">
              <tr>
                <th className="px-4 py-3">{t("เวลา", "Time")}</th>
                <th className="px-4 py-3">{t("เที่ยวบิน", "Flight")}</th>
                <th className="px-4 py-3">{direction === "arrival" ? t("ต้นทาง", "From") : t("ปลายทาง", "To")}</th>
                <th className="px-4 py-3">{t("สถานะ", "Status")}</th>
                <th className="px-4 py-3">{t("ต่อเรือไปเกาะ", "Boat Connection")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {rows.slice(0, 35).map((fl, idx) => {
                const boatSlot =
                  airport === "HDY" && direction === "arrival" ? nextHdyBoat(fl.revisedTime) : null;
                return (
                  <tr key={`${fl.number}-${fl.scheduledTime}-${idx}`} className="transition hover:bg-neutral-50/70">
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <div className="font-mono text-base font-bold text-neutral-900 tabular">
                        {fl.revisedTime}
                      </div>
                      {fl.delayedMinutes > 0 && (
                        <div className="text-[11px] text-amber-700 tabular">
                          {t("เดิม", "Sched")} {fl.scheduledTime} (+{fl.delayedMinutes}m)
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-brand-800">{fl.number}</span>
                        {fl.gate && (
                          <span className="rounded bg-neutral-100 px-1.5 py-0.5 text-[10px] font-semibold text-neutral-600">
                            Gate {fl.gate}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-neutral-500">
                        {fl.airline} {fl.aircraft ? `· ${fl.aircraft}` : ""}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="font-mono font-bold text-neutral-900">{fl.counterpartIata}</span>
                      <p className="text-xs text-neutral-500 truncate max-w-[160px]">{fl.counterpartCity}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge
                        tone={
                          fl.delayedMinutes >= 15
                            ? "warning"
                            : fl.status === "Arrived" || fl.status === "Boarding"
                            ? "success"
                            : "brand"
                        }
                        dot={fl.isLive}
                      >
                        {fl.delayedMinutes >= 15 ? `Delayed +${fl.delayedMinutes}m` : fl.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3.5">
                      {airport === "HDY" && direction === "arrival" ? (
                        boatSlot ? (
                          <Link
                            href={`/search?from=hdy&to=koh-lipe&flight=${encodeURIComponent(fl.number)}&time=${encodeURIComponent(fl.revisedTime)}&van=hongmove-ev`}
                            className="inline-flex items-center gap-1.5 rounded-full bg-brand-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-coral-500"
                          >
                            <span>{t(`ทันเรือ ${boatSlot} · จอง EV`, `Boat ${boatSlot} · Book EV`)}</span>
                            <ArrowRight className="h-3 w-3" />
                          </Link>
                        ) : (
                          <span className="text-xs text-neutral-400">
                            {t("ไม่ทันเรือวันนี้ (แนะนำรอบ 09:30 พรุ่งนี้)", "Next-day 09:30 boat")}
                          </span>
                        )
                      ) : (
                        <Link
                          href={airport === "HDY" ? "/search" : `/destinations/${airport === "HKT" || airport === "KBV" ? "koh-phi-phi" : airport === "USM" || airport === "URT" ? "koh-tao" : "koh-lipe"}`}
                          className="text-xs font-semibold text-brand-700 hover:underline"
                        >
                          {t("ดูเส้นทางเกาะ →", "View island route →")}
                        </Link>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}
