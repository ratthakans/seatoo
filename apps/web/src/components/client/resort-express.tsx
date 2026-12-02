"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Plane, Ship } from "lucide-react";
import { FLIGHTS, PRICING, RENTALS } from "@seatoo/domain/catalog";
import { addDays, nightsBetween } from "@seatoo/domain/engine";
import { thb } from "@seatoo/domain/format";
import { Stay } from "@seatoo/domain/types";
import { useCart, useT } from "@/components/shared/providers";
import { Button, Card, Counter, Input, Segmented } from "@/components/shared/ui";

export function ResortExpress({ stay }: { stay: Stay }) {
  const router = useRouter();
  const { t, l } = useT();
  const { cart, setCart } = useCart();

  const [date, setDate] = useState(cart.search.date);
  const [returnDate, setReturnDate] = useState(cart.search.returnDate);
  const [pax, setPax] = useState(cart.search.pax);
  const [flightCode, setFlightCode] = useState("FD3102");
  const [vanType, setVanType] = useState<"join" | "private">("join");
  const [gearQty, setGearQty] = useState(2);

  const days = nightsBetween(date, returnDate);
  const vanCost = vanType === "private" ? PRICING.vanPrivate : PRICING.vanJoinPerPerson * pax;
  const boatCost = PRICING.boatPerPerson * pax;
  const gearCost = gearQty * RENTALS[0].pricePerDay * days;
  const total = vanCost + boatCost + gearCost;

  function proceed() {
    const fl = FLIGHTS.find((f) => f.code === flightCode) ?? FLIGHTS[0];
    setCart((c) => ({
      ...c,
      search: { from: "hdy", to: "koh-lipe", date, returnDate, pax, flightCode: fl.code, flightTime: fl.arrive },
      transfer: { slotTime: fl.arrive <= "08:40" ? "11:30" : "13:30", operatorId: "andaman-express", vanType },
      stay: undefined,
      rentals: gearQty > 0 ? [{ id: "snorkel-set", qty: gearQty, days }] : [],
      source: { type: "resort", slug: stay.slug },
    }));
    router.push("/checkout");
  }

  return (
    <Card className="p-6 space-y-5">
      <div className="flex items-start gap-3 rounded-xl bg-brand-50/70 p-4 text-sm text-brand-900">
        <Ship className="mt-0.5 h-5 w-5 shrink-0 text-brand-700" />
        <div>
          <p className="font-semibold">{t("จุดส่งเรือหางยาวสำหรับแขกของรีสอร์ท", "Direct beachfront drop-off")}</p>
          <p className="text-xs text-brand-800/80">{l(stay.dropPoint)}</p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-600">{t("วันเช็คอิน", "Check-in")}</label>
          <Input
            type="date"
            value={date}
            onChange={(e) => {
              setDate(e.target.value);
              if (returnDate <= e.target.value) setReturnDate(addDays(e.target.value, 2));
            }}
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-600">{t("วันเช็คเอาท์", "Check-out")}</label>
          <Input type="date" value={returnDate} min={addDays(date, 1)} onChange={(e) => setReturnDate(e.target.value)} />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-600">{t("ผู้โดยสาร", "Guests")}</label>
          <div className="flex h-11 items-center justify-between rounded-xl border border-slate-300 px-3">
            <span className="text-sm font-medium">{pax} {t("ท่าน", "pax")}</span>
            <Counter value={pax} onChange={setPax} min={1} max={10} />
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-slate-600">
            <Plane className="h-3.5 w-3.5 text-brand-700" /> {t("เที่ยวบินลงหาดใหญ่ (HDY)", "Hat Yai arrival flight")}
          </label>
          <select
            value={flightCode}
            onChange={(e) => setFlightCode(e.target.value)}
            className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm font-medium"
          >
            {FLIGHTS.map((f) => (
              <option key={f.code} value={f.code}>
                {f.code} ({f.airline}) · {f.arrive}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-600">{t("ประเภทรถรับส่ง", "Airport transfer")}</label>
          <Segmented
            value={vanType}
            onChange={setVanType}
            className="w-full h-11 items-center"
            options={[
              { value: "join", label: t("รถตู้ VIP", "Shared VIP") },
              { value: "private", label: t("รถส่วนตัว", "Private Van") },
            ]}
          />
        </div>
      </div>

      <div className="flex items-center justify-between rounded-xl border border-slate-200 p-4">
        <div>
          <p className="text-sm font-semibold text-slate-900">{t("เพิ่มเช่าชุดดำน้ำซีลฆ่าเชื้อ", "Add sanitised snorkel set")}</p>
          <p className="text-xs text-slate-500">{t(`ส่งพร้อมเรือถึงหน้ารีสอร์ท · ${thb(150)}/ชุด/วัน`, `Delivered with your boat · ${thb(150)}/set/day`)}</p>
        </div>
        <Counter value={gearQty} onChange={setGearQty} min={0} max={10} />
      </div>

      <div className="flex flex-col items-center justify-between gap-4 border-t border-slate-200 pt-4 sm:flex-row">
        <div>
          <p className="text-xs text-slate-500">{t("ยอดรวมไป-กลับ (รวมค่าท่าเรือ+โป๊ะ)", "Round-trip total (all pier fees included)")}</p>
          <p className="text-2xl font-bold text-slate-900 tabular">{thb(total)}</p>
        </div>
        <Button variant="accent" size="lg" onClick={proceed} className="w-full sm:w-auto">
          {t("ดำเนินการจองต่อ", "Continue to checkout")}
          <ArrowRight className="h-4 w-4" />
        </Button>
      </div>
    </Card>
  );
}
