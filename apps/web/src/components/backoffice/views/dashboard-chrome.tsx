"use client";

import { useRouter } from "next/navigation";
import { LayoutDashboard } from "lucide-react";
import { STAYS } from "@seatoo/domain/catalog";
import { useAuthModal, useT } from "@/components/shared/providers";
import { Button, EmptyState, Select } from "@/components/shared/ui";
import { FindBookingBox } from "@/components/backoffice/views/traveler-view";

/** /dashboard when nobody is signed in. */
export function SignInPrompt() {
  const { t } = useT();
  const { openAuth } = useAuthModal();
  return (
    <EmptyState
      icon={<LayoutDashboard className="h-6 w-6" />}
      title={t("เข้าสู่ระบบเพื่อดูแดชบอร์ด", "Sign in to your dashboard")}
      body={t(
        "แขก: ดูการจองของคุณ · รีสอร์ต / SEATOO Host / ทีมงาน: เข้าด้วยเบอร์โทรที่ลงทะเบียนไว้",
        "Guests: see your bookings · Resorts, SEATOO Hosts and ops: sign in with your registered phone number.",
      )}
      action={<Button onClick={() => openAuth("/dashboard")}>{t("เข้าสู่ระบบ", "Sign in")}</Button>}
    />
  );
}

/** Admin support bar: which resort to look at in the resort view. */
export function AdminResortPicker({ slug }: { slug: string }) {
  const router = useRouter();
  const { t } = useT();
  return (
    <div className="mb-5 flex flex-wrap items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
      <span className="font-semibold">{t("ดูในฐานะรีสอร์ต:", "Viewing as resort:")}</span>
      <Select
        value={slug}
        onChange={(e) => router.push(`/dashboard?view=resort&resort=${encodeURIComponent(e.target.value)}`)}
        className="h-9 w-auto"
      >
        {STAYS.map((s) => (
          <option key={s.slug} value={s.slug}>
            {s.name}
          </option>
        ))}
      </Select>
    </div>
  );
}

/** Admin support bar above a role view the admin opened with `?view=`. */
export function AdminViewingAs({ label }: { label: string }) {
  const { t } = useT();
  return (
    <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
      <span className="font-semibold">{t("โหมดซัพพอร์ต:", "Support mode:")}</span>{" "}
      {t(`กำลังดูหน้าจอ ${label} ด้วยบัญชีแอดมิน`, `viewing the ${label} screen with your admin account`)}
    </div>
  );
}

/** Admin opening the guest view: their own /me is empty, so lead with booking lookup. */
export function AdminGuestLookup() {
  const { t } = useT();
  return (
    <div className="mx-auto max-w-2xl space-y-3">
      <h1 className="text-2xl font-bold text-slate-900">{t("หน้าจอแขก — ค้นหาการจอง", "Guest screen — find a booking")}</h1>
      <p className="text-sm text-slate-600">
        {t("เปิดหน้าการจองตามที่แขกเห็น (/booking/<รหัส>)", "Opens the booking page exactly as the guest sees it (/booking/<code>).")}
      </p>
      <FindBookingBox t={t} />
    </div>
  );
}
