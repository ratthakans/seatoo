"use client";

import { useState } from "react";
import { CheckCircle2, Package, ShieldAlert, Sparkles } from "lucide-react";
import { RENTALS, findRental } from "@seatoo/domain/catalog";
import { fmtDate, thb } from "@seatoo/domain/format";
import { Trip, User } from "@seatoo/domain/types";
import { useAuthModal, useT, useToast } from "@/components/shared/providers";
import { Badge, Button, Card, EmptyState, Switch, Tabs } from "@/components/shared/ui";

export function ShopPortal({
  user,
  rentalTrips,
  initialRentalOff,
}: {
  user: User | null;
  rentalTrips: Trip[];
  initialRentalOff: string[];
}) {
  const { lang, t, l } = useT();
  const { openAuth } = useAuthModal();
  const toast = useToast();

  const [tab, setTab] = useState<"packing" | "inventory">("packing");
  const [rentalOff, setRentalOff] = useState<string[]>(initialRentalOff);
  const [packedCodes, setPackedCodes] = useState<string[]>([]);

  if (!user || (user.role !== "shop" && user.role !== "admin")) {
    return (
      <EmptyState
        icon={<ShieldAlert className="h-6 w-6" />}
        title={t("พอร์ทัลร้านดำน้ำ & เช่าอุปกรณ์", "Dive Shop & Gear Rental Portal")}
        body={t(
          "เข้าสู่ระบบด้วยบัญชีร้านดำน้ำ (074-750-8880) เพื่อจัดเตรียมถุงอุปกรณ์ซีลฆ่าเชื้อและจัดการสต็อก",
          "Sign in with a dive shop account to manage sanitised gear packing and inventory.",
        )}
        action={<Button onClick={() => openAuth("/dashboard")}>{t("เข้าสู่ระบบร้านดำน้ำ", "Dive shop sign in")}</Button>}
      />
    );
  }

  async function toggleRental(id: string, available: boolean) {
    const res = await fetch("/api/misc", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "rental", id, available }),
    });
    if (res.ok) {
      const d = await res.json();
      setRentalOff(d.rentalOff);
      toast("info", available ? t("เปิดให้เช่าแล้ว", "Item available") : t("ปิดชั่วคราวแล้ว", "Item paused"));
    }
  }

  const totalRentalCost = rentalTrips.reduce(
    (sum, tr) => sum + tr.pricing.lines.filter((line) => line.key.startsWith("rent:")).reduce((s, x) => s + x.cost, 0),
    0,
  );
  const totalItems = rentalTrips.reduce((s, tr) => s + tr.cart.rentals.reduce((x, r) => x + r.qty, 0), 0);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="p-5">
          <p className="text-xs text-slate-500">{t("ออเดอร์เช่าอุปกรณ์ทั้งหมด", "Gear rental orders")}</p>
          <p className="mt-1 text-2xl font-bold text-slate-900 tabular">{rentalTrips.length}</p>
        </Card>
        <Card className="p-5">
          <p className="text-xs text-slate-500">{t("จำนวนอุปกรณ์ที่ต้องจัดเตรียม", "Total items booked")}</p>
          <p className="mt-1 text-2xl font-bold text-brand-800 tabular">
            {totalItems} {t("ชิ้น", "items")}
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-xs text-slate-500">{t("รายได้ค่าเช่าส่วนของร้าน (50%)", "Shop rental payout (50%)")}</p>
          <p className="mt-1 text-2xl font-bold text-emerald-700 tabular">{thb(totalRentalCost)}</p>
        </Card>
      </div>

      <Tabs
        value={tab}
        onChange={setTab}
        tabs={[
          { value: "packing", label: t("คิวซีลถุง & ส่งขึ้นเรือหางยาว", "Sanitisation & Packing Queue"), count: rentalTrips.length },
          { value: "inventory", label: t("เปิด/ปิดสต็อกอุปกรณ์", "Rental Inventory") },
        ]}
      />

      {tab === "packing" && (
        <div className="space-y-3">
          {rentalTrips.map((tr) => {
            const packed = packedCodes.includes(tr.code) || tr.status === "completed";
            const shopShare = tr.pricing.lines.filter((line) => line.key.startsWith("rent:")).reduce((s, x) => s + x.cost, 0);
            return (
              <Card key={tr.code} className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-brand-800">{tr.code}</span>
                    <span className="text-xs text-slate-500 tabular">
                      {fmtDate(tr.date, lang)} · {t("ส่งขึ้นหางยาว", "Longtail load")} {tr.schedule?.pontoonArrive ?? "13:00"}
                    </span>
                    {packed && (
                      <Badge tone="success">
                        <Sparkles className="h-3 w-3" /> {t("ซีลฆ่าเชื้อแล้ว", "Sanitised & sealed")}
                      </Badge>
                    )}
                  </div>
                  <p className="text-sm font-semibold text-slate-900">
                    {tr.contact.name} ({tr.travelers} pax)
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {tr.cart.rentals.map((r) => {
                      const item = findRental(r.id);
                      return (
                        <Badge key={r.id} tone="neutral">
                          {item ? l(item.name) : r.id} × {r.qty} ({r.days}d)
                        </Badge>
                      );
                    })}
                  </div>
                  <p className="text-xs font-semibold text-emerald-700 tabular">
                    {t("ส่วนแบ่งร้าน", "Shop share")}: {thb(shopShare)}
                  </p>
                </div>

                {packed ? (
                  <Badge tone="success">
                    <CheckCircle2 className="h-3.5 w-3.5" /> {t("พร้อมส่งแล้ว", "Ready")}
                  </Badge>
                ) : (
                  <Button
                    size="sm"
                    variant="primary"
                    onClick={() => {
                      setPackedCodes((prev) => [...prev, tr.code]);
                      toast("success", t(`บันทึกซีลถุงอุปกรณ์ ${tr.code} แล้ว`, `Marked ${tr.code} gear as sealed`));
                    }}
                  >
                    <Package className="h-4 w-4" />
                    {t("ยืนยันซีลถุงแล้ว", "Mark sealed")}
                  </Button>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {tab === "inventory" && (
        <Card className="divide-y divide-slate-100">
          {RENTALS.map((r) => {
            const on = !rentalOff.includes(r.id);
            return (
              <div key={r.id} className="flex items-center justify-between gap-4 p-5">
                <div>
                  <p className="text-sm font-semibold text-slate-900">{l(r.name)}</p>
                  <p className="text-xs text-slate-500">{l(r.description)}</p>
                  <p className="mt-1 text-xs font-medium text-brand-700 tabular">
                    {t("ราคาเช่า", "Rate")}: {thb(r.pricePerDay)}/{t("วัน", "day")} · {t("ร้านได้รับ", "Shop earns")} {thb(r.costPerDay)}/
                    {t("วัน", "day")}
                  </p>
                </div>
                <Switch checked={on} onChange={(v) => toggleRental(r.id, v)} label={r.id} />
              </div>
            );
          })}
        </Card>
      )}
    </div>
  );
}
