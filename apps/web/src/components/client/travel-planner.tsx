"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Anchor,
  ArrowRight,
  Calendar,
  Car,
  CheckCircle2,
  Clock,
  Compass,
  Moon,
  Plane,
  Ship,
  Waves,
  Zap,
} from "lucide-react";
import { FLIGHTS, RETURN_FLIGHTS } from "@seatoo/domain/catalog";
import {
  ROUTE_HUBS,
  RouteHubId,
  TargetBeach,
  calculateJourneyPlan,
  getDailyTideProfile,
} from "@seatoo/domain/tides";
import { toMin } from "@seatoo/domain/engine";
import { VanTier } from "@seatoo/domain/types";
import { useT } from "@/components/shared/providers";
import { Badge, Button, Card, Segmented } from "@/components/shared/ui";

function fmtDuration(mins: number, th: boolean) {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h <= 0) return th ? `${m} นาที` : `${m}m`;
  if (m === 0) return th ? `${h} ชม.` : `${h}h`;
  return th ? `${h} ชม. ${m} น.` : `${h}h ${m}m`;
}

export function TravelPlanner({ defaultDate }: { defaultDate: string }) {
  const { lang, t, l } = useT();
  const isTh = lang === "th";

  const [hubId, setHubId] = useState<RouteHubId>("hdy-lipe");
  const [date, setDate] = useState(defaultDate);
  const [direction, setDirection] = useState<"outbound" | "return">("outbound");
  const [flightTime, setFlightTime] = useState("08:40");
  const [vanTier, setVanTier] = useState<VanTier>("hongmove-ev");
  const [beach, setBeach] = useState<TargetBeach>("sunrise");
  const [isIntl, setIsIntl] = useState(false);
  const [seaModerate, setSeaModerate] = useState(false);
  const [hoverHour, setHoverHour] = useState<number | null>(null);

  const tideProfile = useMemo(() => getDailyTideProfile(date, hubId), [date, hubId]);
  const plan = useMemo(
    () =>
      calculateJourneyPlan({
        hubId,
        date,
        direction,
        flightTime,
        vanTier,
        beach,
        isInternationalFlight: isIntl,
        seaModerate,
      }),
    [hubId, date, direction, flightTime, vanTier, beach, isIntl, seaModerate]
  );

  // SVG chart dimensions
  const W = 720;
  const H = 200;
  const PAD_X = 28;
  const PAD_Y = 20;
  const MAX_H = 3.4;

  const xForHour = (h: number) => PAD_X + (h / 24) * (W - PAD_X * 2);
  const yForMeters = (m: number) => H - PAD_Y - (m / MAX_H) * (H - PAD_Y * 2);

  const linePath = useMemo(() => {
    return tideProfile.hourly
      .map((pt, i) => `${i === 0 ? "M" : "L"} ${xForHour(pt.hour).toFixed(1)} ${yForMeters(pt.height).toFixed(1)}`)
      .join(" ");
  }, [tideProfile.hourly]);

  const areaPath = useMemo(() => {
    const firstX = xForHour(0).toFixed(1);
    const lastX = xForHour(24).toFixed(1);
    const baseY = (H - PAD_Y).toFixed(1);
    return `${linePath} L ${lastX} ${baseY} L ${firstX} ${baseY} Z`;
  }, [linePath]);

  const boatX = xForHour(toMin(plan.recommendedBoat) / 60);
  const beachMin = toMin(plan.tideAtBeach.time);
  const beachX = xForHour(beachMin / 60);
  const thresholdY = yForMeters(1.2);
  const hoveredPt = hoverHour !== null ? tideProfile.hourly[hoverHour] : null;

  const verdictStyle =
    plan.verdict === "safe"
      ? "border-emerald-200 bg-emerald-50/80 text-emerald-950"
      : plan.verdict === "tight"
      ? "border-amber-200 bg-amber-50/90 text-amber-950"
      : "border-red-200 bg-red-50/90 text-red-950";

  return (
    <div className="space-y-8">
      {/* Gateway Hub Pills */}
      <div className="flex flex-wrap gap-2">
        {ROUTE_HUBS.map((h) => {
          const active = h.id === hubId;
          return (
            <button
              key={h.id}
              type="button"
              onClick={() => setHubId(h.id)}
              className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                active
                  ? "border-brand-800 bg-brand-800 text-white shadow-sm"
                  : "border-[#e7e2d8] bg-white text-neutral-700 hover:border-brand-400 hover:bg-[#f8f6f1]"
              }`}
            >
              <span className="font-mono font-bold">{h.airportCode}</span>
              <span>→</span>
              <span>{l(h.islandName)}</span>
              {h.liveBooking && (
                <span className={`rounded-full px-1.5 py-0.5 text-[10px] ${active ? "bg-emerald-400/20 text-emerald-200" : "bg-emerald-50 text-emerald-700"}`}>
                  LIVE
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Interactive Calculator Controls */}
      <Card className="border-[#e7e2d8] bg-[#f8f6f1] p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Segmented
            value={direction}
            onChange={(v) => {
              const dir = v as "outbound" | "return";
              setDirection(dir);
              setFlightTime(dir === "outbound" ? "08:40" : "16:15");
            }}
            options={[
              { value: "outbound", label: t("ขาไป (สนามบิน → เกาะ)", "Outbound (Airport → Island)") },
              { value: "return", label: t("ขากลับ (เกาะ → สนามบิน)", "Return (Island → Airport)") },
            ]}
          />

          <div className="flex flex-wrap items-center gap-3 text-xs">
            <label className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-neutral-700">
              <input
                type="checkbox"
                checked={isIntl}
                onChange={(e) => setIsIntl(e.target.checked)}
                className="h-4 w-4 rounded border-neutral-300 text-brand-700"
              />
              {t("เที่ยวบินต่างประเทศ (+ตม.)", "International flight")}
            </label>
            <label className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-neutral-700">
              <input
                type="checkbox"
                checked={seaModerate}
                onChange={(e) => setSeaModerate(e.target.checked)}
                className="h-4 w-4 rounded border-neutral-300 text-brand-700"
              />
              {t("คลื่นลมปานกลาง (+15 น.)", "Moderate swell (+15m)")}
            </label>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {/* Date */}
          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-neutral-700">
              <Calendar className="h-3.5 w-3.5 text-brand-700" />
              {t("วันเดินทาง (คำนวณน้ำขึ้นน้ำลง)", "Travel date (for tide)")}
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="h-11 w-full rounded-xl border border-neutral-300 bg-white px-3 text-sm font-semibold text-neutral-900 tabular"
            />
          </div>

          {/* Flight Time */}
          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-neutral-700">
              <Plane className="h-3.5 w-3.5 text-brand-700" />
              {direction === "outbound"
                ? t(`เวลาเครื่องลงที่ ${plan.hub.airportCode}`, `Flight landing at ${plan.hub.airportCode}`)
                : t(`เวลาเครื่องออกจาก ${plan.hub.airportCode}`, `Flight departure from ${plan.hub.airportCode}`)}
            </label>
            <div className="flex gap-1.5">
              <input
                type="time"
                value={flightTime}
                onChange={(e) => setFlightTime(e.target.value)}
                className="h-11 w-28 shrink-0 rounded-xl border border-neutral-300 bg-white px-2.5 text-sm font-bold text-neutral-900 tabular"
              />
              <select
                value=""
                onChange={(e) => e.target.value && setFlightTime(e.target.value)}
                className="h-11 flex-1 min-w-0 rounded-xl border border-neutral-300 bg-white px-2 text-xs font-medium text-neutral-700"
              >
                <option value="">{t("เลือกไฟลต์ยอดนิยม", "Preset flight")}</option>
                {(direction === "outbound" ? FLIGHTS : RETURN_FLIGHTS).map((f) => {
                  const tm = "arrive" in f ? f.arrive : f.departHdy;
                  return (
                    <option key={f.code} value={tm}>
                      {f.code} ({tm})
                    </option>
                  );
                })}
              </select>
            </div>
          </div>

          {/* Airport Taxi Tier */}
          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-neutral-700">
              <Car className="h-3.5 w-3.5 text-emerald-600" />
              {t("แท็กซี่สนามบิน / รถรับส่ง", "Airport taxi / transfer")}
            </label>
            <select
              value={vanTier}
              onChange={(e) => setVanTier(e.target.value as VanTier)}
              className="h-11 w-full rounded-xl border border-neutral-300 bg-white px-3 text-xs font-semibold text-neutral-900"
            >
              <option value="hongmove-ev">
                {plan.hub.taxiOperator} ({plan.hub.privateTaxiMin} {t("นาที · ส่วนตัว", "m · Private")})
              </option>
              <option value="hongmove-mpv">
                {plan.hub.taxiOperator} MPV ({plan.hub.privateTaxiMin} {t("นาที · 4–7 ท่าน", "m · 4–7 pax")})
              </option>
              <option value="join">
                {t(`รถตู้จอย Shared VIP (${plan.hub.sharedVanMin} นาที)`, `Shared VIP Van (${plan.hub.sharedVanMin}m)`)}
              </option>
            </select>
          </div>

          {/* Target Beach */}
          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-neutral-700">
              <Compass className="h-3.5 w-3.5 text-brand-700" />
              {t("หาดปลายทาง (เช็กระดับน้ำเทียบหาด)", "Target beach (tide check)")}
            </label>
            <select
              value={beach}
              onChange={(e) => setBeach(e.target.value as TargetBeach)}
              className="h-11 w-full rounded-xl border border-neutral-300 bg-white px-3 text-xs font-semibold text-neutral-900"
            >
              <option value="pattaya">{t("หาดพัทยา (Pattaya Beach — น้ำลึก)", "Pattaya Beach (Deep access)")}</option>
              <option value="sunrise">{t("หาดซันไรส์ (Sunrise Beach — แนวปะการัง)", "Sunrise Beach (Reef shelf)")}</option>
              <option value="sunset">{t("หาดซันเซ็ต (Sunset Beach)", "Sunset Beach")}</option>
            </select>
          </div>
        </div>
      </Card>

      {/* Verdict Banner */}
      <div className={`flex flex-col justify-between gap-4 rounded-2xl border p-5 sm:flex-row sm:items-center ${verdictStyle}`}>
        <div className="flex items-start gap-3">
          {plan.verdict === "safe" ? (
            <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-600" />
          ) : (
            <AlertTriangle className="mt-0.5 h-6 w-6 shrink-0 text-amber-600" />
          )}
          <div>
            <p className="text-base font-bold">{l(plan.verdictLabel)}</p>
            <p className="mt-0.5 text-xs opacity-85">
              {l(plan.hub.airportName)} ↔ {l(plan.hub.pierName)} ({plan.hub.distanceKm} km) ↔ {l(plan.hub.islandName)}
            </p>
          </div>
        </div>
        {plan.hub.liveBooking && (
          <Link
            href={`/search?from=hdy&to=koh-lipe&date=${date}&flightTime=${flightTime}&van=${vanTier}`}
            className="shrink-0"
          >
            <Button variant="primary" size="md">
              {t(`จองรอบเรือ ${plan.recommendedBoat} น.`, `Book ${plan.recommendedBoat} slot`)}
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        )}
      </div>

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 divide-y divide-[#e7e2d8] overflow-hidden rounded-2xl border border-[#e7e2d8] bg-white lg:grid-cols-4 lg:divide-x lg:divide-y-0">
        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-neutral-500">{t("เวลารวม Door-to-Beach", "Total door-to-beach")}</p>
          <p className="mt-1.5 text-2xl font-bold text-neutral-900 tabular">{fmtDuration(plan.totalDurationMin, isTh)}</p>
          <p className="mt-0.5 text-[11px] text-neutral-500">
            {plan.trafficExtraMin > 0
              ? t("รวมเผื่อรถติด +15 น. แล้ว", "Incl. +15m peak traffic")
              : t("การจราจรปกติ", "Normal road traffic")}
          </p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-neutral-500">
            {direction === "outbound" ? t("เรือสปีดโบ๊ทที่แนะนำ", "Recommended boat") : t("เรือขากลับที่ต้องขึ้น", "Required return boat")}
          </p>
          <p className="mt-1.5 text-2xl font-bold text-brand-800 tabular">{plan.recommendedBoat} {t("น.", "")}</p>
          <p className="mt-0.5 text-[11px] text-neutral-500">{l(plan.hub.pierName)}</p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-neutral-500">
            {direction === "outbound" ? t("เวลาเผื่อที่ท่าเรือ", "Pier buffer") : t("เวลาก่อนเช็คอินปิด", "Check-in margin")}
          </p>
          <p className={`mt-1.5 text-2xl font-bold tabular ${plan.pierBufferMin >= 25 ? "text-emerald-700" : plan.pierBufferMin >= 0 ? "text-amber-600" : "text-red-600"}`}>
            {plan.pierBufferMin >= 0 ? `+${plan.pierBufferMin}` : plan.pierBufferMin} {t("นาที", "min")}
          </p>
          <p className="mt-0.5 text-[11px] text-neutral-500">{t("ด้วย Seatoo 1-QR Fast-Track", "With 1-QR Fast-Track")}</p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-neutral-500">{t("ระดับน้ำตอนเทียบหาด", "Tide at beach landing")}</p>
          <p className="mt-1.5 text-2xl font-bold text-neutral-900 tabular">{plan.tideAtBeach.height.toFixed(1)} {t("ม.", "m")}</p>
          <p className="mt-0.5 text-[11px] text-neutral-500">
            {plan.tideAtBeach.trend === "rising" ? t("▲ น้ำกำลังขึ้น", "▲ Rising tide") : t("▼ น้ำกำลังลง", "▼ Falling tide")}
          </p>
        </div>
      </div>

      {/* Main 2-Column Layout: Timeline + 24h Tide Chart */}
      <div className="grid gap-6 lg:grid-cols-12 items-start">
        {/* Left: Minute-by-Minute Journey Breakdown */}
        <Card className="lg:col-span-6 p-5 sm:p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-neutral-900">
                {t("ตารางคำนวณเวลาเดินทางทีละช่วง", "Step-by-step travel time breakdown")}
              </h2>
              <p className="text-xs text-neutral-500">
                {t("รวมเวลาแท็กซี่สนามบิน เช็คอิน Fast-Track เรือ และน้ำขึ้นน้ำลง", "Includes airport taxi, pier fast-track, crossing & tide adjustment")}
              </p>
            </div>
            <Badge tone="brand">
              <Zap className="h-3 w-3" /> {plan.hub.taxiOperator}
            </Badge>
          </div>

          <div className="relative space-y-4 pl-6 before:absolute before:left-[11px] before:top-3 before:bottom-3 before:w-0.5 before:bg-[#e7e2d8]">
            {plan.legs.map((leg) => {
              const Icon =
                leg.kind === "airport"
                  ? Plane
                  : leg.kind === "taxi"
                  ? Car
                  : leg.kind === "pier"
                  ? Anchor
                  : leg.kind === "boat"
                  ? Ship
                  : Waves;
              return (
                <div key={leg.id} className="relative rounded-xl border border-[#e7e2d8] bg-white p-4">
                  <span className="absolute -left-[25px] top-4 flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-brand-800 text-white shadow-sm">
                    <Icon className="h-3 w-3" />
                  </span>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-bold text-neutral-900">{l(leg.label)}</p>
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#f8f6f1] px-2.5 py-0.5 text-xs font-bold text-brand-800 tabular">
                      <Clock className="h-3 w-3" />
                      {leg.startTime} – {leg.endTime} ({leg.durationMin} {t("น.", "m")})
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-neutral-600">{l(leg.detail)}</p>
                  {leg.note && (
                    <p className="mt-2 rounded-lg bg-amber-50 px-2.5 py-1.5 text-[11px] font-medium text-amber-900">
                      ⚠ {l(leg.note)}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </Card>

        {/* Right: 24-Hour Tide Chart & Beach Landing Advisory */}
        <div className="lg:col-span-6 space-y-5">
          <Card className="p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="flex items-center gap-1.5 text-base font-bold text-neutral-900">
                  <Waves className="h-4 w-4 text-brand-700" />
                  {t("กราฟน้ำขึ้นน้ำลง 24 ชม.", "24-hour Andaman tide chart")}
                </h2>
                <p className="mt-0.5 flex items-center gap-1.5 text-xs text-neutral-500">
                  <Moon className="h-3.5 w-3.5 text-amber-500" />
                  {l(tideProfile.lunarLabel)}
                </p>
              </div>
              {hoveredPt ? (
                <div className="rounded-lg bg-brand-900 px-2.5 py-1 text-xs font-bold text-white tabular">
                  {hoveredPt.time} · {hoveredPt.height.toFixed(2)}m
                </div>
              ) : (
                <Badge tone={tideProfile.tideCycle === "spring" ? "warning" : "brand"}>
                  {tideProfile.tideCycle === "spring"
                    ? t("น้ำเกิด (Spring Tide)", "Spring Tide")
                    : tideProfile.tideCycle === "neap"
                    ? t("น้ำตาย (Neap Tide)", "Neap Tide")
                    : t("น้ำปกติ", "Normal Tide")}
                </Badge>
              )}
            </div>

            {/* Interactive SVG Tide Curve */}
            <div className="overflow-x-auto">
              <svg viewBox={`0 0 ${W} ${H}`} className="w-full min-w-[440px]">
                <defs>
                  <linearGradient id="tideFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#2EC4B6" stopOpacity="0.45" />
                    <stop offset="100%" stopColor="#0A2E5C" stopOpacity="0.04" />
                  </linearGradient>
                </defs>

                {/* Horizontal meter gridlines */}
                {[0, 1, 2, 3].map((m) => (
                  <g key={m}>
                    <line
                      x1={PAD_X}
                      x2={W - PAD_X}
                      y1={yForMeters(m)}
                      y2={yForMeters(m)}
                      stroke="#e7e2d8"
                      strokeDasharray="3 3"
                    />
                    <text x={4} y={yForMeters(m) + 4} fontSize="10" fill="#94a3b8">
                      {m}m
                    </text>
                  </g>
                ))}

                {/* Low-tide reef threshold (1.2m) */}
                <line
                  x1={PAD_X}
                  x2={W - PAD_X}
                  y1={thresholdY}
                  y2={thresholdY}
                  stroke="#E76F51"
                  strokeWidth="1.2"
                  strokeDasharray="5 4"
                />
                <text x={W - PAD_X - 4} y={thresholdY - 5} textAnchor="end" fontSize="10" fill="#E76F51" fontWeight="600">
                  {t("1.2m แนวปะการังน้ำตื้น", "1.2m Shallow Reef Line")}
                </text>

                {/* Area & Curve */}
                <path d={areaPath} fill="url(#tideFill)" />
                <path d={linePath} fill="none" stroke="#0A2E5C" strokeWidth="2.5" strokeLinejoin="round" />

                {/* Boat departure vertical pin */}
                <line x1={boatX} x2={boatX} y1={PAD_Y} y2={H - PAD_Y} stroke="#0A2E5C" strokeWidth="1.5" strokeDasharray="3 2" />
                <circle cx={boatX} cy={yForMeters(plan.tideAtPier.height)} r="5" fill="#0A2E5C" stroke="#ffffff" strokeWidth="2" />
                <text x={boatX} y={13} textAnchor="middle" fontSize="10" fill="#0A2E5C" fontWeight="700">
                  {t("เรือ", "Boat")} {plan.recommendedBoat}
                </text>

                {/* Beach arrival vertical pin */}
                <line x1={beachX} x2={beachX} y1={PAD_Y} y2={H - PAD_Y} stroke="#E76F51" strokeWidth="1.5" strokeDasharray="3 2" />
                <circle cx={beachX} cy={yForMeters(plan.tideAtBeach.height)} r="5" fill="#E76F51" stroke="#ffffff" strokeWidth="2" />

                {/* Interactive hover hit zones */}
                {tideProfile.hourly.map((pt) => (
                  <g key={pt.hour}>
                    <rect
                      x={xForHour(pt.hour) - 12}
                      y={PAD_Y}
                      width={24}
                      height={H - PAD_Y * 2}
                      fill="transparent"
                      className="cursor-pointer"
                      onMouseEnter={() => setHoverHour(pt.hour)}
                      onMouseLeave={() => setHoverHour(null)}
                    />
                    {pt.hour % 3 === 0 && (
                      <text x={xForHour(pt.hour)} y={H - 4} textAnchor="middle" fontSize="10" fill="#64748b">
                        {String(pt.hour).padStart(2, "0")}:00
                      </text>
                    )}
                  </g>
                ))}
              </svg>
            </div>

            {/* High / Low Tide Peaks */}
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {tideProfile.extremes.slice(0, 4).map((ex, i) => (
                <div
                  key={i}
                  className={`rounded-xl border p-2.5 text-center ${
                    ex.type === "high" ? "border-brand-200 bg-brand-50/50" : "border-amber-200 bg-amber-50/50"
                  }`}
                >
                  <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-500">
                    {ex.type === "high" ? t("▲ น้ำขึ้นสูงสุด", "▲ High Tide") : t("▼ น้ำลงต่ำสุด", "▼ Low Tide")}
                  </p>
                  <p className="mt-0.5 text-sm font-bold text-neutral-900 tabular">{ex.time}</p>
                  <p className="text-xs font-semibold text-brand-800 tabular">{ex.height.toFixed(2)} m</p>
                </div>
              ))}
            </div>
          </Card>

          {/* Beach Landing Tide Advisory */}
          <Card
            className={`p-5 space-y-2 ${
              plan.beachAdvisory.tone === "success"
                ? "border-emerald-200 bg-emerald-50/60"
                : plan.beachAdvisory.tone === "warning"
                ? "border-amber-200 bg-amber-50/70"
                : "border-red-200 bg-red-50/70"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-bold text-neutral-900">{l(plan.beachAdvisory.title)}</p>
              <Badge tone={plan.beachAdvisory.tone}>
                {plan.tideAtBeach.time} · {plan.tideAtBeach.height.toFixed(1)}m
              </Badge>
            </div>
            <p className="text-xs leading-relaxed text-neutral-700">{l(plan.beachAdvisory.detail)}</p>
          </Card>
        </div>
      </div>
    </div>
  );
}
