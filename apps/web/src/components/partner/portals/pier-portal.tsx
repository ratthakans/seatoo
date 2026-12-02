"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, CheckCircle2, Download, QrCode, ShieldAlert, Ship } from "lucide-react";
import { fmtDate } from "@seatoo/domain/format";
import { Trip, TripLeg, User } from "@seatoo/domain/types";
import { useAuthModal, useT, useToast } from "@/components/shared/providers";
import { QrScannerCard } from "@/components/partner/qr-scanner-card";
import { Badge, Button, Card, EmptyState, Tabs } from "@/components/shared/ui";

export function PierPortal({
  user,
  initialManifest,
}: {
  user: User | null;
  initialManifest: { trip: Trip; leg: TripLeg }[];
}) {
  const router = useRouter();
  const { lang, t } = useT();
  const { openAuth } = useAuthModal();
  const toast = useToast();

  const [tab, setTab] = useState<"manifest" | "scan">("manifest");
  const [slotFilter, setSlotFilter] = useState<string>("all");
  const [items, setItems] = useState(initialManifest);
  const [busy, setBusy] = useState<string | null>(null);

  const slots = useMemo(() => {
    const s = new Set<string>();
    items.forEach((i) => {
      if (i.trip.schedule?.boatDepart) s.add(i.trip.schedule.boatDepart);
    });
    return Array.from(s).sort();
  }, [items]);

  const filtered = useMemo(() => {
    if (slotFilter === "all") return items;
    return items.filter((i) => i.trip.schedule?.boatDepart === slotFilter);
  }, [items, slotFilter]);

  if (!user || (user.role !== "pier" && user.role !== "admin")) {
    return (
      <EmptyState
        icon={<ShieldAlert className="h-6 w-6" />}
        title={t("เคาน์เตอร์เช็คอินท่าเรือปากบารา", "Pak Bara Pier Fast-Track Desk")}
        body={t("เข้าสู่ระบบด้วยบัญชีเจ้าหน้าที่ท่าเรือ (074-882-1900) เพื่อเช็คอินผู้โดยสารขึ้นสปีดโบ๊ท", "Sign in with a pier staff account to manage speedboat manifests and fast-track boarding.")}
        action={<Button onClick={() => openAuth("/partner/pier")}>{t("เข้าสู่ระบบเจ้าหน้าที่ท่าเรือ", "Pier staff sign in")}</Button>}
      />
    );
  }

  async function boardGuest(tripCode: string, legId: string) {
    setBusy(`${tripCode}-${legId}`);
    try {
      const res = await fetch("/api/partner", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tripCode, legId, status: "completed", partnerId: "pier-mind" }),
      });
      if (!res.ok) return;
      const d = await res.json();
      setItems((prev) => prev.map((x) => (x.trip.code === tripCode && x.leg.id === legId ? { trip: d.trip, leg: d.leg } : x)));
      toast("success", t("เช็คอิน Fast-Track ขึ้นสปีดโบ๊ทแล้ว", "Boarded via Fast-Track"));
      router.refresh();
    } finally {
      setBusy(null);
    }
  }

  const boardedCount = filtered.filter((x) => x.leg.status === "completed").length;
  const remainingCount = filtered.length - boardedCount;
  const totalPax = filtered.reduce((s, x) => s + x.trip.travelers, 0);

  function exportManifestCsv() {
    const header = [
      "BookingCode",
      "Date",
      "BoatTime",
      "PassengerFullName",
      "ID_or_Passport",
      "Nationality",
      "ParkFeeTHB",
      "LeadPhone",
      "Status",
      "FeesCleared",
    ];
    const rows: string[][] = [];
    filtered.forEach(({ trip, leg }) => {
      const list =
        trip.passengers && trip.passengers.length > 0
          ? trip.passengers
          : Array.from({ length: trip.travelers }, (_, idx) => ({
              fullName: idx === 0 ? trip.contact.name : `${trip.contact.name} (Guest ${idx + 1})`,
              idNumber: "PENDING-AT-DESK",
              nationality: "TH" as const,
            }));
      list.forEach((p) => {
        rows.push([
          trip.code,
          leg.date,
          trip.schedule?.boatDepart ?? leg.time,
          `"${p.fullName.replace(/"/g, '""')}"`,
          `"${(p.idNumber || "PENDING").replace(/"/g, '""')}"`,
          p.nationality,
          String(p.nationality === "INTL" ? 200 : 40),
          trip.contact.phone,
          leg.status === "completed" ? "BOARDED" : "WAITING",
          "YES",
        ]);
      });
    });
    const csv = "\uFEFF" + [header.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `Seatoo-PakBara-MarineDept-Manifest-${slotFilter}.csv`;
    a.click();
    toast("success", t("ดาวน์โหลดใบ Manifest กรมเจ้าท่า (รายบุคคล CSV) แล้ว", "Marine Dept per-passenger Manifest CSV downloaded"));
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="p-5">
          <p className="text-xs text-slate-500">{t("ผู้โดยสารใน Manifest", "Passengers in manifest")}</p>
          <p className="mt-1 text-2xl font-bold text-slate-900 tabular">{totalPax} {t("ท่าน", "pax")}</p>
        </Card>
        <Card className="p-5">
          <p className="text-xs text-slate-500">{t("เช็คอินขึ้นเรือแล้ว", "Boarded bookings")}</p>
          <p className="mt-1 text-2xl font-bold text-emerald-700 tabular">{boardedCount} / {filtered.length}</p>
        </Card>
        <Card className="p-5">
          <p className="text-xs text-slate-500">{t("ค่าธรรมเนียมท่าเรือ+อุทยานฯ", "Pre-cleared fees")}</p>
          <p className="mt-1 text-base font-bold text-brand-800">{t("เคลียร์ล่วงหน้า 100%", "100% Pre-cleared")}</p>
        </Card>
      </div>

      <Tabs
        value={tab}
        onChange={setTab}
        tabs={[
          { value: "manifest", label: t("รายชื่อขึ้นเรือแยกรอบ", "Sailing Manifest"), count: filtered.length },
          { value: "scan", label: t("สแกน Fast-Track QR", "Fast-Track Scanner") },
        ]}
      />

      {tab === "manifest" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setSlotFilter("all")}
                className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                  slotFilter === "all" ? "bg-brand-800 text-white" : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
                }`}
              >
                {t("ทุกรอบเรือ", "All sailings")}
              </button>
              {slots.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSlotFilter(s)}
                  className={`rounded-xl px-3.5 py-2 text-xs font-semibold tabular transition ${
                    slotFilter === s ? "bg-brand-800 text-white" : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {t("เรือรอบ", "Boat")} {s}
                </button>
              ))}
            </div>

            <Button size="sm" variant="outline" onClick={exportManifestCsv}>
              <Download className="h-4 w-4" />
              {t("Export ใบ Manifest (CSV)", "Export Manifest CSV")}
            </Button>
          </div>

          {remainingCount > 0 && (
            <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-semibold text-amber-900">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
              <span>
                {t(
                  `ยังรอเช็คอินอีก ${remainingCount} บุ๊กกิ้ง — กรุณาตรวจเช็กก่อนปล่อยเรือเพื่อป้องกันลูกค้าตกเรือ`,
                  `${remainingCount} booking(s) still awaiting check-in — verify before closing boarding gate.`
                )}
              </span>
            </div>
          )}

          <div className="space-y-3">
            {filtered.map(({ trip, leg }) => {
              const boarded = leg.status === "completed";
              return (
                <Card key={`${trip.code}-${leg.id}`} className="flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-brand-800">{trip.code}</span>
                      <Badge tone="brand">
                        <Ship className="h-3 w-3" /> {trip.schedule?.boatDepart ?? leg.time}
                      </Badge>
                      <span className="text-xs text-slate-500 tabular">{fmtDate(leg.date, lang)}</span>
                      <Badge tone="success">{t("จ่ายค่าท่าเรือ+อุทยานฯ แล้ว", "Fees cleared")}</Badge>
                    </div>
                    <p className="text-sm font-semibold text-slate-900">
                      {trip.contact.name} · <span className="tabular">{trip.travelers} {t("ท่าน", "pax")}</span>
                    </p>
                    <p className="text-xs text-slate-500">
                      {t("เช่าอุปกรณ์", "Gear")}: {trip.cart.rentals.reduce((s, r) => s + r.qty, 0)} {t("ชิ้น", "items")} · {trip.contact.phone}
                    </p>
                  </div>

                  {boarded ? (
                    <Badge tone="success">
                      <CheckCircle2 className="h-3.5 w-3.5" /> {t("ขึ้นสปีดโบ๊ทแล้ว", "Boarded")}
                    </Badge>
                  ) : (
                    <Button size="sm" variant="accent" loading={busy === `${trip.code}-${leg.id}`} onClick={() => boardGuest(trip.code, leg.id)}>
                      <QrCode className="h-4 w-4" /> {t("เช็คอินขึ้นเรือ", "Check in & board")}
                    </Button>
                  )}
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {tab === "scan" && (
        <QrScannerCard
          partnerId="pier-mind"
          defaultCode={filtered.find((x) => x.leg.status !== "completed")?.trip.code ?? ""}
          title={t("สแกน 1-QR หน้าท่าปากบารา", "Pak Bara Fast-Track QR Check-in")}
          subtitle={t("สแกนบัตรผ่านผู้โดยสารเพื่อออกตั๋วและยืนยันขึ้นสปีดโบ๊ท", "Scan traveler E-Ticket to clear pier entry and board speedboat.")}
          onScanned={(trip, leg) => {
            setItems((prev) => prev.map((x) => (x.trip.code === trip.code && x.leg.id === leg.id ? { trip, leg } : x)));
            router.refresh();
          }}
        />
      )}
    </div>
  );
}
