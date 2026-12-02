"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, MapPin, Ship, ShoppingBag } from "lucide-react";
import { Stay } from "@seatoo/domain/types";
import { nightsBetween } from "@seatoo/domain/engine";
import { thb } from "@seatoo/domain/format";
import { useCart, useT, useToast } from "@/components/shared/providers";
import { Button, Card, Rating } from "@/components/shared/ui";

export function StayDetail({ stay }: { stay: Stay }) {
  const router = useRouter();
  const { t, l } = useT();
  const { cart, setCart } = useCart();
  const toast = useToast();

  const nights = nightsBetween(cart.search.date, cart.search.returnDate);
  const rooms = Math.ceil(cart.search.pax / 2);
  const total = stay.pricePerNight * rooms * nights;

  function addStay(goCheckout: boolean) {
    setCart((c) => ({ ...c, stay: { slug: stay.slug } }));
    toast("success", t(`เพิ่ม ${stay.name} ลงทริปแล้ว`, `Added ${stay.name} to your trip`));
    if (goCheckout) router.push("/checkout");
  }

  return (
    <div className="grid gap-8 lg:grid-cols-12 items-start">
      <div className="lg:col-span-7 space-y-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <MapPin className="h-4 w-4 text-brand-700" />
            <span>
              {l(stay.beach)} · {t("เกาะหลีเป๊ะ", "Koh Lipe")}
            </span>
            <span>·</span>
            <Rating value={stay.rating} reviews={stay.reviews} />
          </div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">{stay.name}</h1>
          <p className="text-base leading-relaxed text-slate-600">{l(stay.summary)}</p>
        </div>

        <div className="rounded-2xl border border-brand-100 bg-brand-50/60 p-4 flex items-start gap-3">
          <Ship className="mt-0.5 h-5 w-5 shrink-0 text-brand-700" />
          <div>
            <p className="text-sm font-semibold text-brand-900">{t("จุดจอดเรือส่งหน้าหาด", "Direct boat landing")}</p>
            <p className="mt-0.5 text-sm text-brand-800/80">{l(stay.dropPoint)}</p>
          </div>
        </div>

        <div className="border-t border-slate-200 pt-6">
          <h2 className="text-base font-semibold text-slate-900">{t("สิ่งอำนวยความสะดวก", "Amenities")}</h2>
          <div className="mt-3 grid grid-cols-2 gap-2.5">
            {stay.amenities.map((a, i) => (
              <div key={i} className="flex items-center gap-2 text-sm text-slate-700">
                <Check className="h-4 w-4 text-emerald-600" />
                <span>{l(a)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-4">
        <Card className="p-5 sm:p-6 space-y-4">
          <div className="flex items-baseline justify-between">
            <div>
              <span className="text-2xl font-bold text-slate-900 tabular">{thb(stay.pricePerNight)}</span>
              <span className="text-sm text-slate-500"> / {t("คืน", "night")}</span>
            </div>
            <span className="text-xs text-slate-500">
              {rooms} {t("ห้อง", "rm")} · {nights} {t("คืน", "nights")}
            </span>
          </div>

          <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-sm">
            <span className="text-slate-600">{t("รวมค่าที่พัก", "Stay total")}</span>
            <span className="text-xl font-bold text-slate-900 tabular">{thb(total)}</span>
          </div>

          <Button variant="accent" size="lg" block onClick={() => addStay(true)}>
            {t("จองห้องพักนี้", "Reserve stay")}
          </Button>
          <Button variant="outline" block onClick={() => addStay(false)}>
            <ShoppingBag className="h-4 w-4" />
            {t("เพิ่มลงทริปเพื่อจองพร้อมรถ-เรือ", "Add to trip bag")}
          </Button>
        </Card>

        <Card className="p-4 text-sm">
          <p className="font-semibold text-slate-900">{t("จองห้องกับรีสอร์ทไว้แล้ว?", "Already booked your room?")}</p>
          <p className="mt-1 text-xs text-slate-500">
            {t(
              "จองเฉพาะรถรับส่งและเรือส่งตรงถึงหน้าหาดของรีสอร์ทนี้ได้",
              "Add airport van, speedboat and beachfront longtail directly to this resort.",
            )}
          </p>
          <Link href={`/r/${stay.slug}`} className="mt-2.5 inline-block text-xs font-semibold text-brand-700 hover:underline">
            {t("จองเฉพาะรถและเรือถึงหน้ารีสอร์ท →", "Book transfers to this resort →")}
          </Link>
        </Card>
      </div>

      {/* Mobile Sticky Bottom Bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-neutral-200 bg-white/95 px-4 py-3 shadow-pop backdrop-blur-md lg:hidden">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-[11px] text-neutral-500">
              {nights} {t("คืน", "nights")}
            </p>
            <p className="text-lg font-bold text-neutral-900 tabular">{thb(total)}</p>
          </div>
          <Button variant="accent" onClick={() => addStay(true)}>
            {t("จองห้องพักนี้", "Reserve stay")}
          </Button>
        </div>
      </div>
    </div>
  );
}
