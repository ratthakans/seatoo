"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Calendar, Check, Clock, MapPin, ShoppingBag, Users } from "lucide-react";
import { Experience, Partner } from "@seatoo/domain/types";
import { addDays } from "@seatoo/domain/engine";
import { thb } from "@seatoo/domain/format";
import { useCart, useT, useToast } from "@/components/shared/providers";
import { Avatar, Badge, Button, Card, Input, Rating, Switch } from "@/components/shared/ui";

export function ExperienceDetail({ exp, captain }: { exp: Experience; captain?: Partner }) {
  const router = useRouter();
  const { t, l } = useT();
  const { cart, setCart } = useCart();
  const toast = useToast();

  const [date, setDate] = useState(addDays(cart.search.date, 1));
  const [time, setTime] = useState(exp.slots[0]);
  const [split, setSplit] = useState(false);
  const [splitSlots, setSplitSlots] = useState(Math.min(4, exp.maxGuests));

  const units = exp.priceUnit === "person" ? cart.search.pax : 1;
  const fullTotal = exp.price * units;
  const perPerson = Math.ceil(exp.price / Math.max(2, splitSlots));
  const dueNow = split && exp.splittable ? perPerson : fullTotal;

  function add(goCheckout: boolean) {
    const refParam = typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("ref") : null;
    setCart((c) => {
      const others = c.experiences.filter((e) => e.slug !== exp.slug);
      return {
        ...c,
        experiences: [...others, { slug: exp.slug, date, time, split: split && exp.splittable, splitSlots }],
        ...(refParam ? { source: { type: "affiliate" as const, slug: refParam } } : {}),
      };
    });
    toast("success", t("เพิ่มกิจกรรมลงทริปแล้ว", "Added to your trip"));
    if (goCheckout) router.push("/checkout");
  }

  return (
    <div className="grid gap-8 lg:grid-cols-12 items-start">
      <div className="lg:col-span-7 space-y-6">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Rating value={exp.rating} reviews={exp.reviews} />
            <span className="text-slate-300">·</span>
            <span className="inline-flex items-center gap-1 text-sm text-slate-600">
              <Clock className="h-4 w-4 text-slate-400" /> {l(exp.duration)}
            </span>
            <span className="text-slate-300">·</span>
            <span className="inline-flex items-center gap-1 text-sm text-slate-600">
              <Users className="h-4 w-4 text-slate-400" /> {t(`สูงสุด ${exp.maxGuests} ท่าน`, `Up to ${exp.maxGuests} guests`)}
            </span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">{l(exp.title)}</h1>
          <p className="text-base leading-relaxed text-slate-600">{l(exp.description)}</p>
        </div>

        {/* Highlights */}
        <div className="border-t border-slate-200 pt-6">
          <h2 className="text-base font-semibold text-slate-900">{t("ไฮไลต์ของทริป", "Highlights")}</h2>
          <ul className="mt-3 space-y-2">
            {exp.highlights.map((h, i) => (
              <li key={i} className="flex items-start gap-2.5 text-sm text-slate-700">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <span>{l(h)}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Includes */}
        <div className="border-t border-slate-200 pt-6">
          <h2 className="text-base font-semibold text-slate-900">{t("สิ่งที่รวมอยู่ในแพ็กเกจ", "What's included")}</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {exp.includes.map((inc, i) => (
              <Badge key={i} tone="neutral">
                {l(inc)}
              </Badge>
            ))}
          </div>
          <p className="mt-4 flex items-center gap-1.5 text-sm text-slate-600">
            <MapPin className="h-4 w-4 text-slate-400" />
            <span className="font-medium text-slate-800">{t("จุดนัดพบ:", "Meeting point:")}</span> {l(exp.meetingPoint)}
          </p>
        </div>

        {/* Captain */}
        {captain && (
          <Card className="p-5">
            <div className="flex items-start gap-3.5">
              <Avatar name={captain.name} className="h-12 w-12 text-base" />
              <div className="flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-semibold text-slate-900">{captain.name}</h3>
                  <Rating value={captain.rating} className="text-xs" />
                  {captain.handle && <span className="text-xs text-slate-500">{captain.handle}</span>}
                </div>
                <p className="mt-0.5 text-xs text-slate-500">{captain.vehicle}</p>
                {captain.bio && <p className="mt-2 text-sm text-slate-600">{l(captain.bio)}</p>}
              </div>
            </div>
          </Card>
        )}
      </div>

      {/* Right sticky booking card */}
      <div className="lg:col-span-5 lg:sticky lg:top-24">
        <Card className="p-5 sm:p-6 space-y-5">
          <div className="flex items-baseline justify-between">
            <div>
              <span className="text-2xl font-bold text-slate-900 tabular">{thb(exp.price)}</span>
              <span className="text-sm text-slate-500"> / {exp.priceUnit === "boat" ? t("ลำ", "boat") : t("ท่าน", "person")}</span>
            </div>
            <Rating value={exp.rating} />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 flex items-center gap-1 text-xs font-medium text-slate-600">
                <Calendar className="h-3.5 w-3.5" /> {t("วันที่ออกทริป", "Trip date")}
              </label>
              <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
            <div>
              <label className="mb-1.5 flex items-center gap-1 text-xs font-medium text-slate-600">
                <Clock className="h-3.5 w-3.5" /> {t("รอบเวลา", "Departure")}
              </label>
              <div className="flex gap-2">
                {exp.slots.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setTime(s)}
                    className={`h-11 flex-1 rounded-xl border text-sm font-semibold tabular transition ${
                      time === s ? "border-brand-800 bg-brand-50 text-brand-800" : "border-slate-300 text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {exp.splittable && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-slate-900">{t("หารค่าเรือกับเพื่อน", "Split boat with friends")}</p>
                  <p className="text-xs text-slate-500">
                    {t("จ่ายเฉพาะส่วนของคุณแล้วส่งลิงก์ให้เพื่อน", "Pay your share now and send friends a link")}
                  </p>
                </div>
                <Switch checked={split} onChange={setSplit} label="Split boat" />
              </div>

              {split && (
                <div className="flex items-center justify-between border-t border-slate-200 pt-3 text-sm">
                  <span className="text-slate-600">{t("จำนวนคนหาร", "Split between")}</span>
                  <div className="flex items-center gap-2">
                    <select
                      value={splitSlots}
                      onChange={(e) => setSplitSlots(Number(e.target.value))}
                      className="h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-sm font-semibold"
                    >
                      {Array.from({ length: exp.maxGuests - 1 }, (_, i) => i + 2).map((n) => (
                        <option key={n} value={n}>
                          {n} {t("คน", "people")}
                        </option>
                      ))}
                    </select>
                    <span className="font-bold text-brand-800 tabular">
                      {thb(perPerson)}/{t("คน", "ea")}
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="flex items-center justify-between border-t border-slate-100 pt-4 text-sm">
            <span className="text-slate-600">
              {split && exp.splittable ? t("ยอดชำระของคุณวันนี้", "Your share today") : t("ยอดรวม", "Total")}
            </span>
            <span className="text-xl font-bold text-slate-900 tabular">{thb(dueNow)}</span>
          </div>

          <div className="flex flex-col gap-2">
            <Button variant="accent" size="lg" block onClick={() => add(true)}>
              {t("จองเลย", "Book now")}
            </Button>
            <Button variant="outline" size="md" block onClick={() => add(false)}>
              <ShoppingBag className="h-4 w-4" />
              {t("เพิ่มลงทริปเพื่อจองพร้อมรถ-เรือ", "Add to trip bag")}
            </Button>
          </div>
        </Card>
      </div>

      {/* Mobile Sticky Bottom Bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-neutral-200 bg-white/95 px-4 py-3 shadow-pop backdrop-blur-md lg:hidden">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-[11px] text-neutral-500">{split && exp.splittable ? t("ยอดของคุณ", "Your share") : t("รวม", "Total")}</p>
            <p className="text-lg font-bold text-neutral-900 tabular">{thb(dueNow)}</p>
          </div>
          <Button variant="accent" onClick={() => add(true)}>
            {t("จองเลย", "Book now")}
          </Button>
        </div>
      </div>
    </div>
  );
}
