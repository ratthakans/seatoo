"use client";

import { useState } from "react";
import Link from "next/link";
import { Bell, CheckCircle2, Plus } from "lucide-react";
import { RentalItem, Stay } from "@seatoo/domain/types";
import { nightsBetween } from "@seatoo/domain/engine";
import { thb } from "@seatoo/domain/format";
import { useCart, useT, useToast } from "@/components/shared/providers";
import { Button, Card, Input, Img, Rating, cn } from "@/components/shared/ui";

export function WaitlistForm({ destination }: { destination: string }) {
  const { t } = useT();
  const toast = useToast();
  const [contact, setContact] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!contact.trim()) return;
    setLoading(true);
    try {
      const res = await fetch("/api/misc", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ destination, contact }),
      });
      if (res.ok) {
        setDone(true);
        toast("success", t("ลงทะเบียนแจ้งเตือนแล้ว", "You're on the list"));
      }
    } finally {
      setLoading(false);
    }
  }

  if (done) {
    return (
      <div className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-800">
        <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
        <span>{t("เราจะแจ้งเตือนคุณทันทีเมื่อเส้นทางนี้เปิดจอง", "We'll notify you as soon as bookings open.")}</span>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-2 sm:flex-row">
      <Input
        required
        value={contact}
        onChange={(e) => setContact(e.target.value)}
        placeholder={t("อีเมลหรือเบอร์โทรศัพท์", "Email or mobile number")}
        className="flex-1"
      />
      <Button type="submit" loading={loading}>
        <Bell className="h-4 w-4" />
        {t("แจ้งเตือนเมื่อเปิดจอง", "Notify me")}
      </Button>
    </form>
  );
}

export function RentalGrid({ items, disabledIds }: { items: RentalItem[]; disabledIds: string[] }) {
  const { t, l } = useT();
  const { cart, setCart } = useCart();
  const toast = useToast();
  const days = nightsBetween(cart.search.date, cart.search.returnDate);

  function addRental(item: RentalItem) {
    setCart((c) => {
      const existing = c.rentals.find((r) => r.id === item.id);
      const next = existing
        ? c.rentals.map((r) => (r.id === item.id ? { ...r, qty: r.qty + 1, days } : r))
        : [...c.rentals, { id: item.id, qty: 1, days }];
      return { ...c, rentals: next };
    });
    toast("success", t(`เพิ่ม ${item.name.th} ลงทริปแล้ว`, `Added ${item.name.en} to your trip`));
  }

  return (
    <div className="grid gap-4 sm:grid-cols-3">
      {items.map((item) => {
        const off = disabledIds.includes(item.id);
        const inCart = cart.rentals.find((r) => r.id === item.id)?.qty ?? 0;
        return (
          <Card key={item.id} className="flex flex-col overflow-hidden">
            <div className="aspect-[16/10] bg-slate-100">
              <Img src={item.image} alt={l(item.name)} className="h-full w-full" />
            </div>
            <div className="flex flex-1 flex-col p-4">
              <h3 className="text-sm font-semibold text-slate-900">{l(item.name)}</h3>
              <p className="mt-1 text-xs text-slate-500">{l(item.description)}</p>
              <div className="mt-auto flex items-center justify-between pt-4">
                <div>
                  <span className="text-base font-bold text-slate-900 tabular">{thb(item.pricePerDay)}</span>
                  <span className="text-xs text-slate-500"> / {t("วัน", "day")}</span>
                </div>
                <Button size="sm" variant={inCart > 0 ? "secondary" : "outline"} disabled={off} onClick={() => addRental(item)}>
                  <Plus className="h-3.5 w-3.5" />
                  {off
                    ? t("หมดชั่วคราว", "Unavailable")
                    : inCart > 0
                    ? `${t("เพิ่มแล้ว", "Added")} (${inCart})`
                    : t("เพิ่มลงทริป", "Add")}
                </Button>
              </div>
            </div>
          </Card>
        );
      })}
    </div>
  );
}

export function StayFilterGrid({ stays }: { stays: Stay[] }) {
  const { t, l } = useT();
  const [beach, setBeach] = useState<"all" | "Sunrise Beach" | "Pattaya Beach">("all");

  const filtered = beach === "all" ? stays : stays.filter((s) => s.beach.en === beach);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: "all" as const, label: t(`ทั้งหมด (${stays.length})`, `All (${stays.length})`) },
            { id: "Sunrise Beach" as const, label: t("หาดซันไรส์", "Sunrise Beach") },
            { id: "Pattaya Beach" as const, label: t("หาดพัทยา", "Pattaya Beach") },
          ] as const
        ).map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => setBeach(opt.id)}
            className={cn(
              "rounded-full px-4 py-1.5 text-xs font-semibold transition",
              beach === opt.id
                ? "bg-brand-900 text-white"
                : "border border-[#e7e2d8] bg-white text-neutral-700 hover:bg-[#f8f6f1]"
            )}
          >
            {opt.label}
          </button>
        ))}
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {filtered.map((s) => (
          <Link key={s.slug} href={`/stays/${s.slug}`} className="group block">
            <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-[#f8f6f1]">
              <Img src={s.image} alt={s.name} className="h-full w-full transition duration-700 group-hover:scale-105" />
              <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-0.5 text-[11px] font-semibold text-neutral-800">
                {l(s.beach)}
              </span>
            </div>
            <div className="mt-3 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <h3 className="truncate text-sm font-semibold text-neutral-900 group-hover:text-brand-700">{s.name}</h3>
                <Rating value={s.rating} className="text-xs shrink-0" />
              </div>
              <p className="text-sm font-bold text-neutral-900 tabular">
                {thb(s.pricePerNight)} <span className="text-xs font-normal text-neutral-500">/ {t("คืน", "night")}</span>
              </p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
