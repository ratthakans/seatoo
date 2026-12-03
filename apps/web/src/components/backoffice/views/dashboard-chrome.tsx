"use client";

import { useRouter } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { label } from "@seatoo/design-tokens";
import { RESORTS } from "@seatoo/domain/resorts";
import { useT } from "@/components/shared/providers";
import { Button, EmptyState, Select } from "@/components/shared/ui";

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
        className="h-9 w-auto min-w-0 max-w-full"
      >
        {RESORTS.map((s) => (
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

/**
 * X-1 · Signed-in account whose role has no Backoffice view any more (captain / shop / brand were cut).
 * Not a redirect to /login: that page sends signed-in users straight back to /dashboard.
 */
export function NoBackofficeAccess() {
  const router = useRouter();
  const { t, lang } = useT();
  async function signOut() {
    await fetch("/api/v1/auth/logout", { method: "POST" });
    router.push("/login?next=/dashboard");
    router.refresh();
  }
  return (
    <div data-testid="no-backoffice-access">
      <EmptyState
        icon={<ShieldAlert className="h-6 w-6" />}
        title={t("บัญชีนี้ไม่มีหน้าหลังบ้าน", "This account has no Backoffice access")}
        body={t(
          "หน้านี้สำหรับรีสอร์ต, SEATOO Host, คนขับ และทีมปฏิบัติการ ติดต่อทีม SEATOO ถ้าคิดว่าบัญชีนี้ควรเข้าได้",
          "This area is for resorts, SEATOO Hosts, drivers and the operations team. Contact the SEATOO team if this account should have access.",
        )}
        action={
          <Button variant="outline" onClick={signOut}>
            {label("action.sign_out", lang)}
          </Button>
        }
      />
    </div>
  );
}
