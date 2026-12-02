"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, Plane, QrCode, ShieldCheck, Waves, Zap } from "lucide-react";
import { ORIGINS, PRICING } from "@seatoo/domain/catalog";
import { fmtDate, thb } from "@seatoo/domain/format";
import { getTideAt } from "@seatoo/domain/tides";
import { TransferOption, VanTier } from "@seatoo/domain/types";
import { useCart, useT, useToast } from "@/components/shared/providers";
import { Badge, Button, Card, Segmented, cn } from "@/components/shared/ui";

interface Props {
  from: string;
  to: string;
  date: string;
  returnDate: string;
  pax: number;
  flightCode?: string;
  flightTime?: string;
  initialVan?: VanTier;
  options: TransferOption[];
}

export function SearchResults({ from, to, date, returnDate, pax, flightCode, flightTime, initialVan, options }: Props) {
  const router = useRouter();
  const { lang, t, l } = useT();
  const { cart, setCart } = useCart();
  const toast = useToast();

  const [vanType, setVanType] = useState<VanTier>(initialVan ?? cart.transfer?.vanType ?? "hongmove-ev");
  const [sort, setSort] = useState<"recommended" | "earliest" | "price">("recommended");
  const [onlyAvailable, setOnlyAvailable] = useState(true);

  const originLabel = l(ORIGINS.find((o) => o.id === from)?.name) || from;
  const originShort = ORIGINS.find((o) => o.id === from)?.short ?? from.toUpperCase();

  const filtered = useMemo(() => {
    let list = [...options];
    if (onlyAvailable) list = list.filter((o) => o.status !== "unreachable" && o.seatsLeft >= pax);
    if (sort === "earliest") list.sort((a, b) => (a.slotTime < b.slotTime ? -1 : 1));
    else if (sort === "price") list.sort((a, b) => a.pricePerPerson - b.pricePerPerson);
    return list;
  }, [options, onlyAvailable, sort, pax]);

  function totalFor(opt: TransferOption) {
    const boat = PRICING.boatPerPerson * pax;
    const van =
      from === "pakbara"
        ? 0
        : vanType === "hongmove-mpv"
        ? PRICING.hongmoveMpv
        : vanType === "hongmove-ev" || vanType === "private"
        ? PRICING.hongmoveEv
        : PRICING.vanJoinPerPerson * pax;
    return boat + van;
  }

  function selectOption(opt: TransferOption) {
    setCart((c) => ({
      ...c,
      search: { from, to, date, returnDate, pax, flightCode, flightTime },
      transfer: { slotTime: opt.slotTime, operatorId: opt.operator.id, vanType },
    }));
    toast(
      "success",
      t(`เลือกเที่ยวเรือ ${opt.slotTime} น. แล้ว`, `Selected ${opt.slotTime} sailing`),
      t("ดำเนินการต่อเพื่อเลือกบริการเสริมหรือชำระเงิน", "Continue to add stays, experiences or checkout")
    );
    router.push("/checkout");
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-[#e7e2d8] pb-5 sm:flex-row sm:items-end">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-neutral-500">
            <span>{originLabel} → {t("เกาะหลีเป๊ะ", "Koh Lipe")}</span>
            <span>·</span>
            <span>{fmtDate(date, lang)} – {fmtDate(returnDate, lang)}</span>
            <span>·</span>
            <span>{pax} {t("ท่าน", pax > 1 ? "guests" : "guest")}</span>
            {flightCode && (
              <>
                <span>·</span>
                <span className="inline-flex items-center gap-1 font-semibold text-brand-700">
                  <Plane className="h-3.5 w-3.5" /> {flightCode} ({flightTime})
                </span>
              </>
            )}
          </div>
          <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-neutral-900">
            {t("เลือกเที่ยวเดินทางไป-กลับ", "Select round-trip connection")}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {from !== "pakbara" && (
            <Segmented
              value={vanType === "private" ? "hongmove-ev" : vanType}
              onChange={(v) => setVanType(v as VanTier)}
              options={[
                { value: "join", label: t("Shared VIP", "Shared VIP") },
                {
                  value: "hongmove-ev",
                  label: (
                    <span className="inline-flex items-center gap-1">
                      <Zap className="h-3.5 w-3.5 text-emerald-600" />
                      Hong Move EV
                    </span>
                  ),
                },
                { value: "hongmove-mpv", label: "Hong Move MPV" },
              ]}
            />
          )}
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as typeof sort)}
            className="h-10 rounded-xl border border-neutral-200 bg-white px-3 text-sm font-medium text-neutral-700 focus:border-brand-500 focus:outline-none"
          >
            <option value="recommended">{t("แนะนำ", "Recommended")}</option>
            <option value="earliest">{t("ออกเช้าสุด", "Earliest")}</option>
            <option value="price">{t("ราคาต่ำสุด", "Lowest price")}</option>
          </select>
        </div>
      </div>

      {/* Included & Price Clarity strip */}
      <div className="space-y-2">
        {from !== "pakbara" && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200/80 bg-emerald-50/60 px-4 py-2.5 text-xs text-emerald-950">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <Zap className="h-3.5 w-3.5 text-emerald-600" />
              {vanType === "join"
                ? t(
                    "กำลังเลือก: Shared VIP (เริ่ม ฿1,900/ท่าน · กระเป๋าใหญ่ 1 ใบ/ท่าน) · เลือกรอบเรือขากลับได้ในขั้นถัดไป (09:30 / 11:30 / 13:30)",
                    "Selected: Shared VIP (from ฿1,900/pax · 1 large bag/pax) · Return boat time (09:30 / 11:30 / 13:30) synced at checkout"
                  )
                : vanType === "hongmove-mpv"
                ? t(
                    "กำลังเลือก: Hong Move 100% EV MPV (BYD M6 · 4–7 ท่าน · ใส่กระเป๋า 28\" ได้ 5–6 ใบ) · สลับเป็น Shared VIP เริ่ม ฿1,900/ท่าน",
                    "Selected: Hong Move 100% EV MPV (BYD M6 · 4–7 pax · fits 5–6 large 28\" bags) · Switch to Shared VIP from ฿1,900/pax"
                  )
                : t(
                    "กำลังเลือก: Hong Move 100% EV ส่วนตัว (BYD Atto 3 · 1–3 ท่าน · ใส่กระเป๋า 28\" ได้ 2–3 ใบ) · สลับเป็น Shared VIP เริ่ม ฿1,900/ท่าน",
                    "Selected: Private Hong Move 100% EV (BYD Atto 3 · 1–3 pax · fits 2–3 large 28\" bags) · Switch to Shared VIP from ฿1,900/pax"
                  )}
            </span>
            {vanType !== "join" && (
              <button
                type="button"
                onClick={() => setVanType("join")}
                className="font-semibold text-emerald-800 underline underline-offset-2 hover:text-emerald-950"
              >
                {t("สลับเป็น Shared VIP", "Switch to Shared VIP")}
              </button>
            )}
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e7e2d8] bg-[#f8f6f1] px-4 py-3 text-xs text-neutral-700">
          <div className="flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <QrCode className="h-4 w-4 text-brand-700" />
              {t("รวมค่าท่าเรือ + ค่าโป๊ะ + เรือหางยาวถึงหน้าหาด", "Pier, pontoon & beachfront longtail included")}
            </span>
            <span className="inline-flex items-center gap-1.5 font-medium">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              {t("รับประกันต่อเรือทันตามเวลาไฟล์ท", "Flight-synced connection")}
            </span>
            <Link
              href="/planner"
              className="inline-flex items-center gap-1 font-semibold text-brand-700 underline underline-offset-2 hover:text-brand-900"
            >
              <Waves className="h-3.5 w-3.5" />
              {t("เช็กกราฟน้ำขึ้นน้ำลง & คำนวณเวลาละเอียด →", "Open Time & Tide Calculator →")}
            </Link>
          </div>
          <label className="inline-flex cursor-pointer items-center gap-2 font-medium text-neutral-700">
            <input
              type="checkbox"
              checked={onlyAvailable}
              onChange={(e) => setOnlyAvailable(e.target.checked)}
              className="h-4 w-4 accent-brand-800"
            />
            {t("แสดงเฉพาะเที่ยวที่ต่อทัน", "Reachable only")}
          </label>
        </div>
      </div>

      {/* Results list */}
      <div className="space-y-4">
        {filtered.length === 0 ? (
          <Card className="p-10 text-center">
            <p className="text-base font-semibold text-neutral-900">
              {t("ไม่มีเที่ยวเรือที่ทันเวลาเที่ยวบินนี้", "No sailings match this flight time")}
            </p>
            <p className="mt-1 text-sm text-neutral-500">
              {t("ลองเปลี่ยนเที่ยวบินเป็นรอบเช้ากว่า 12:30 น. หรือกดแสดงเที่ยวทั้งหมด", "Try an earlier flight before 12:30 or show all sailings.")}
            </p>
            <Button variant="outline" size="sm" className="mt-4" onClick={() => setOnlyAvailable(false)}>
              {t("แสดงทุกเที่ยวเรือ", "Show all sailings")}
            </Button>
          </Card>
        ) : (
          filtered.map((opt) => {
            const total = totalFor(opt);
            const selected =
              cart.transfer?.slotTime === opt.slotTime &&
              cart.transfer?.operatorId === opt.operator.id;
            const disabled = opt.status === "unreachable" || opt.seatsLeft < pax;
            const arrivalTide = getTideAt(date, opt.schedule.beachArrive, "hdy-lipe");

            return (
              <Card
                key={`${opt.slotTime}-${opt.operator.id}`}
                className={cn(
                  "p-5 sm:p-6 transition hover:border-neutral-300",
                  selected && "border-brand-800 ring-1 ring-brand-800",
                  disabled && "opacity-55"
                )}
              >
                <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
                  {/* Left: Airline-grade horizontal route visualizer */}
                  <div className="flex-1 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-neutral-900">{opt.operator.name}</span>
                        <span className="text-xs text-neutral-500">· {l(opt.operator.vessel)}</span>
                        {opt.status === "recommended" && (
                          <Badge tone="brand">{t("เวลาพอดีที่สุด", "Best match")}</Badge>
                        )}
                        {opt.status === "tight" && (
                          <Badge tone="warning">{t(`ต่อเรือ ${opt.schedule.bufferMin} นาที`, `${opt.schedule.bufferMin}m transfer`)}</Badge>
                        )}
                        {opt.status === "unreachable" && (
                          <Badge tone="danger">{t("ไม่ทันเที่ยวบิน", "Misses flight")}</Badge>
                        )}
                        <Badge tone={arrivalTide.level === "high" || arrivalTide.level === "mid" ? "success" : "warning"}>
                          <Waves className="h-3 w-3" />
                          {arrivalTide.level === "high"
                            ? t(`น้ำขึ้น ${arrivalTide.height.toFixed(1)}ม. เทียบหาดสบาย`, `High tide ${arrivalTide.height.toFixed(1)}m`)
                            : arrivalTide.level === "mid"
                            ? t(`น้ำกลาง ${arrivalTide.height.toFixed(1)}ม.`, `Mid tide ${arrivalTide.height.toFixed(1)}m`)
                            : t(`น้ำลง ${arrivalTide.height.toFixed(1)}ม. น้ำตื้น`, `Low tide ${arrivalTide.height.toFixed(1)}m`)}
                        </Badge>
                      </div>
                      <span
                        className={cn(
                          "text-xs font-semibold tabular",
                          opt.seatsLeft <= 10 ? "text-coral-600" : "text-neutral-500"
                        )}
                      >
                        {t(`ว่าง ${opt.seatsLeft}/${opt.operator.capacity} ที่นั่ง`, `${opt.seatsLeft}/${opt.operator.capacity} seats left`)}
                      </span>
                    </div>

                    {/* Horizontal Route Line */}
                    <div className="flex items-center gap-2 sm:gap-4">
                      {from !== "pakbara" && (
                        <>
                          <div className="shrink-0">
                            <p className="text-lg font-bold tracking-tight text-neutral-900 tabular">{opt.schedule.vanPickup}</p>
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">{originShort}</p>
                          </div>
                          <div className="flex flex-1 flex-col items-center">
                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700">
                              {vanType !== "join" && <Zap className="h-2.5 w-2.5" />}
                              {vanType === "hongmove-mpv"
                                ? "Hong Move EV MPV · 1h45m"
                                : vanType === "hongmove-ev" || vanType === "private"
                                ? "Hong Move 100% EV · 1h45m"
                                : t("Hong Move × VIP · 1h45m", "Hong Move × VIP · 1h45m")}
                            </span>
                            <div className="mt-1 flex w-full items-center">
                              <span className="h-2 w-2 rounded-full border-2 border-brand-800 bg-white" />
                              <span className="h-px flex-1 bg-neutral-300" />
                              <span className="h-2 w-2 rounded-full bg-brand-800" />
                            </div>
                          </div>
                        </>
                      )}

                      <div className="shrink-0 text-center">
                        <p className="text-lg font-bold tracking-tight text-brand-800 tabular">{opt.schedule.boatDepart}</p>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">PBK</p>
                      </div>

                      <div className="flex flex-1 flex-col items-center">
                        <span className="text-[10px] font-medium text-neutral-400">
                          {t("สปีดโบ๊ท + หางยาว 1h50m", "Boat + Longtail 1h50m")}
                        </span>
                        <div className="mt-1 flex w-full items-center">
                          <span className="h-2 w-2 rounded-full bg-brand-800" />
                          <span className="h-px flex-1 border-t border-dashed border-brand-400" />
                          <span className="h-2 w-2 rounded-full bg-emerald-600" />
                        </div>
                      </div>

                      <div className="shrink-0 text-right">
                        <p className="text-lg font-bold tracking-tight text-emerald-700 tabular">{opt.schedule.beachArrive}</p>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">LIPE BEACH</p>
                      </div>
                    </div>
                  </div>

                  {/* Right: Price & CTA */}
                  <div className="flex items-center justify-between gap-4 border-t border-neutral-100 pt-4 lg:w-52 lg:flex-col lg:items-end lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
                    <div className="lg:text-right">
                      <p className="text-[11px] text-neutral-500">
                        {t(`ไป-กลับ · ${pax} ท่าน`, `Round trip · ${pax} pax`)}
                      </p>
                      <p className="text-2xl font-bold tracking-tight text-neutral-900 tabular">{thb(total)}</p>
                      <p className="text-[11px] text-neutral-400 tabular">
                        {thb(Math.round(total / pax))}/{t("ท่าน", "pax")}
                      </p>
                    </div>
                    <Button
                      variant={selected ? "primary" : "accent"}
                      disabled={disabled}
                      onClick={() => selectOption(opt)}
                      className="rounded-full lg:w-full"
                    >
                      {selected ? (
                        <>
                          <Check className="h-4 w-4" />
                          {t("เลือกแล้ว", "Selected")}
                        </>
                      ) : (
                        <>
                          {t("เลือกเที่ยวนี้", "Select")}
                          <ArrowRight className="h-4 w-4" />
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}
