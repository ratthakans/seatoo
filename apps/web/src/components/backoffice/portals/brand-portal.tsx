"use client";

import { useState } from "react";
import { CheckCircle2, PackageCheck, ShieldAlert, Shirt, Truck } from "lucide-react";
import { STAYS, TRY_ON } from "@seatoo/domain/catalog";
import { fmtDate, thb } from "@seatoo/domain/format";
import { Trip, User } from "@seatoo/domain/types";
import { useAuthModal, useT, useToast } from "@/components/shared/providers";
import { Badge, Button, Card, EmptyState, Tabs } from "@/components/shared/ui";

export function BrandPortal({ user, tryOnTrips }: { user: User | null; tryOnTrips: Trip[] }) {
  const { lang, t, l } = useT();
  const { openAuth } = useAuthModal();
  const toast = useToast();

  const [tab, setTab] = useState<"orders" | "tryons" | "placements">("orders");
  const [shipped, setShipped] = useState<string[]>([]);

  if (!user || (user.role !== "brand" && user.role !== "admin")) {
    return (
      <EmptyState
        icon={<ShieldAlert className="h-6 w-6" />}
        title={t("พอร์ทัลแบรนด์แฟชั่น & อุปกรณ์ Try-on", "Lifestyle Brand Try-On Portal")}
        body={t(
          "เข้าสู่ระบบด้วยบัญชีแบรนด์พาร์ทเนอร์ (082-333-4444) เพื่อติดตามยอดลองสินค้าที่รีสอร์ทและคิวจัดส่งกลับบ้าน",
          "Sign in with a brand account to track resort try-on conversions and home deliveries.",
        )}
        action={<Button onClick={() => openAuth("/dashboard")}>{t("เข้าสู่ระบบแบรนด์", "Brand sign in")}</Button>}
      />
    );
  }

  const orders = tryOnTrips.filter((tr) => tr.purchasedTryOn.length > 0);
  const totalSales = orders.reduce(
    (s, tr) => s + tr.purchasedTryOn.reduce((x, id) => x + (TRY_ON.find((i) => i.id === id)?.price ?? 0), 0),
    0,
  );
  const netBrandRevenue = Math.round(totalSales * 0.75);
  const conversionPct = tryOnTrips.length > 0 ? Math.round((orders.length / tryOnTrips.length) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-4">
        <Card className="p-5">
          <p className="text-xs text-slate-500">{t("คำขอลองที่รีสอร์ท", "Resort try-ons")}</p>
          <p className="mt-1 text-2xl font-bold text-slate-900 tabular">{tryOnTrips.length}</p>
        </Card>
        <Card className="p-5">
          <p className="text-xs text-slate-500">{t("ลองแล้วสั่งซื้อกลับบ้าน", "Converted orders")}</p>
          <p className="mt-1 text-2xl font-bold text-brand-800 tabular">{orders.length}</p>
        </Card>
        <Card className="p-5">
          <p className="text-xs text-slate-500">{t("อัตราการซื้อจริง", "Conversion rate")}</p>
          <p className="mt-1 text-2xl font-bold text-slate-900 tabular">{conversionPct}%</p>
        </Card>
        <Card className="p-5">
          <p className="text-xs text-slate-500">{t("รายได้สุทธิแบรนด์ (75%)", "Net brand payout")}</p>
          <p className="mt-1 text-2xl font-bold text-emerald-700 tabular">{thb(netBrandRevenue)}</p>
        </Card>
      </div>

      <Tabs
        value={tab}
        onChange={setTab}
        tabs={[
          { value: "orders", label: t("คิวจัดส่งกลับบ้าน", "Home-Delivery Orders"), count: orders.length },
          { value: "tryons", label: t("แขกที่ขอลองที่รีสอร์ท", "Active Resort Try-ons"), count: tryOnTrips.length },
          { value: "placements", label: t("จุดฝากวาง Zero-Stock", "Resort Placements") },
        ]}
      />

      {tab === "orders" && (
        <div className="space-y-3">
          {orders.length === 0 ? (
            <EmptyState icon={<Truck className="h-6 w-6" />} title={t("ยังไม่มีคำสั่งซื้อส่งกลับบ้าน", "No home-delivery orders yet")} />
          ) : (
            orders.map((tr) => {
              const isShipped = shipped.includes(tr.code);
              return (
                <Card key={tr.code} className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-brand-800">{tr.code}</span>
                      <span className="text-xs text-slate-500">{fmtDate(tr.date, lang)}</span>
                      <Badge tone={isShipped ? "success" : "coral"}>
                        {isShipped ? t("จัดส่งแล้ว", "Shipped") : t("รอแพ็กส่ง", "Ready to ship")}
                      </Badge>
                    </div>
                    <p className="text-sm font-semibold text-slate-900">
                      {tr.contact.name} · {tr.contact.phone}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {tr.purchasedTryOn.map((id) => {
                        const item = TRY_ON.find((i) => i.id === id);
                        return (
                          <Badge key={id} tone="neutral">
                            {item ? `${item.brand} · ${l(item.name)} (${thb(item.price)})` : id}
                          </Badge>
                        );
                      })}
                    </div>
                  </div>
                  {isShipped ? (
                    <Badge tone="success">
                      <CheckCircle2 className="h-3.5 w-3.5" /> {t("ส่งพัสดุแล้ว", "Dispatched")}
                    </Badge>
                  ) : (
                    <Button
                      size="sm"
                      variant="primary"
                      onClick={() => {
                        setShipped((p) => [...p, tr.code]);
                        toast("success", t("บันทึกการจัดส่งพัสดุแล้ว", "Marked as shipped"));
                      }}
                    >
                      <PackageCheck className="h-4 w-4" />
                      {t("ยืนยันจัดส่งพัสดุ", "Mark shipped")}
                    </Button>
                  )}
                </Card>
              );
            })
          )}
        </div>
      )}

      {tab === "tryons" && (
        <div className="space-y-3">
          {tryOnTrips.map((tr) => (
            <Card key={tr.code} className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-brand-800">{tr.code}</span>
                  <span className="text-xs text-slate-500">{fmtDate(tr.date, lang)}</span>
                </div>
                <p className="mt-0.5 text-sm font-semibold text-slate-900">{tr.contact.name}</p>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {tr.cart.tryOn.map((id) => {
                    const item = TRY_ON.find((i) => i.id === id);
                    return (
                      <Badge key={id} tone="brand">
                        <Shirt className="h-3 w-3" /> {item ? l(item.name) : id}
                      </Badge>
                    );
                  })}
                </div>
              </div>
              <Badge tone={tr.purchasedTryOn.length > 0 ? "success" : "neutral"}>
                {tr.purchasedTryOn.length > 0 ? t("สั่งซื้อแล้ว", "Purchased") : t("รอทดลองที่รีสอร์ท", "Scheduled")}
              </Badge>
            </Card>
          ))}
        </div>
      )}

      {tab === "placements" && (
        <div className="grid gap-4 sm:grid-cols-2">
          {STAYS.map((stay) => (
            <Card key={stay.slug} className="p-5 flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-slate-900">{stay.name}</p>
                <p className="text-xs text-slate-500">
                  {l(stay.beach)} · {TRY_ON.length} SKUs {t("วางหน้ารีสอร์ท", "hosted")}
                </p>
              </div>
              <Badge tone="success">{t("พร้อมให้ลอง", "Active")}</Badge>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
