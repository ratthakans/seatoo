"use client";

import { useRouter } from "next/navigation";
import { RESORTS } from "@seatoo/domain/resorts";
import { useT } from "@/components/shared/providers";
import { Select } from "@/components/shared/ui";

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
