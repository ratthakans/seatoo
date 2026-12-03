"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Calendar, Search, Ticket, Users } from "lucide-react";
import { findDestination } from "@seatoo/domain/catalog";
import { fmtDate, thb } from "@seatoo/domain/format";
import { label } from "@seatoo/design-tokens";
import { Lang, Trip, User } from "@seatoo/domain/types";
import { useAuthModal, useT } from "@/components/shared/providers";
import { Badge, Button, Card, EmptyState, Input, Tabs } from "@/components/shared/ui";

/** Status words come from @seatoo/design-tokens; `in_progress` (legacy trips only) has no token yet. */
const STATUS_BADGE: Record<Trip["status"], { tone: "brand" | "success" | "warning" | "danger" | "neutral"; text: (lang: Lang) => string }> =
  {
    pending_payment: { tone: "warning", text: (lang) => label("booking.pending_payment", lang) },
    confirmed: { tone: "brand", text: (lang) => label("booking.confirmed", lang) },
    in_progress: { tone: "success", text: (lang) => (lang === "en" ? "In progress" : "กำลังเดินทาง") },
    completed: { tone: "neutral", text: (lang) => label("booking.completed", lang) },
    cancelled: { tone: "danger", text: (lang) => label("booking.cancelled", lang) },
  };

export function TripsList({ user, trips }: { user: User | null; trips: Trip[] }) {
  const router = useRouter();
  const { lang, t, l } = useT();
  const { openAuth } = useAuthModal();

  const [tab, setTab] = useState<"upcoming" | "past">("upcoming");
  const [lookup, setLookup] = useState("");

  const upcoming = trips.filter((x) => x.status !== "completed" && x.status !== "cancelled");
  const past = trips.filter((x) => x.status === "completed" || x.status === "cancelled");
  const list = tab === "upcoming" ? upcoming : past;

  function findByCode(e: React.FormEvent) {
    e.preventDefault();
    if (lookup.trim()) router.push(`/trips/${lookup.trim().toUpperCase()}`);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t("ทริปของฉัน", "My Trips")}</h1>
          {user && (
            <p className="mt-1 text-sm text-slate-500">
              {user.name} · {user.points.toLocaleString()} {t("คะแนนสะสม Seatoo", "Seatoo points")}
            </p>
          )}
        </div>

        <form onSubmit={findByCode} className="flex gap-2">
          <Input
            value={lookup}
            onChange={(e) => setLookup(e.target.value)}
            placeholder={t("ค้นหาด้วยรหัสการจอง (เช่น SE...)", "Lookup by booking code")}
            className="w-56 uppercase"
          />
          <Button type="submit" variant="outline">
            <Search className="h-4 w-4" />
          </Button>
        </form>
      </div>

      {!user ? (
        <EmptyState
          icon={<Ticket className="h-6 w-6" />}
          title={t("เข้าสู่ระบบเพื่อดูทริปของคุณ", "Sign in to view your trips")}
          body={t(
            "ดู E-Ticket ติดตามสถานะรถ-เรือ และจัดการการจองทั้งหมดได้ในที่เดียว",
            "Access your E-Tickets, track live transfers and manage bookings.",
          )}
          action={<Button onClick={() => openAuth("/trips")}>{label("action.sign_in", lang)}</Button>}
        />
      ) : (
        <>
          <Tabs
            value={tab}
            onChange={setTab}
            tabs={[
              { value: "upcoming", label: t("กำลังจะมาถึง", "Upcoming"), count: upcoming.length },
              { value: "past", label: t("ที่ผ่านมา / ยกเลิก", "Past & cancelled"), count: past.length },
            ]}
          />

          {list.length === 0 ? (
            <EmptyState
              icon={<Ticket className="h-6 w-6" />}
              title={t("ไม่มีทริปในรายการนี้", "No trips here yet")}
              action={
                <Button href="/search" variant="accent">
                  {t("ค้นหาทริปใหม่", "Plan a trip")}
                </Button>
              }
            />
          ) : (
            <div className="space-y-4">
              {list.map((trip) => {
                const dest = findDestination(trip.destination);
                const st = STATUS_BADGE[trip.status];
                return (
                  <Card key={trip.code} className="p-5 transition hover:border-slate-300">
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-sm font-bold text-brand-800">{trip.code}</span>
                          <Badge tone={st.tone} dot>
                            {st.text(lang)}
                          </Badge>
                          {trip.splitIds.length > 0 && (
                            <Badge tone="coral">
                              <Users className="h-3 w-3" /> {t("มีลิงก์หารค่าเรือ", "Split boat")}
                            </Badge>
                          )}
                        </div>
                        <h2 className="text-base font-semibold text-slate-900">{dest ? l(dest.name) : trip.destination}</h2>
                        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="h-3.5 w-3.5" />
                            {fmtDate(trip.date, lang)} – {fmtDate(trip.returnDate, lang)}
                          </span>
                          <span>·</span>
                          <span>
                            {trip.travelers} {t("ท่าน", "pax")}
                          </span>
                          <span>·</span>
                          <span className="font-semibold text-slate-800 tabular">{thb(trip.pricing.total)}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <Button href={`/trips/${trip.code}`} variant="primary" size="sm">
                          {t("เปิด E-Ticket", "Open E-Ticket")}
                          <ArrowRight className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
