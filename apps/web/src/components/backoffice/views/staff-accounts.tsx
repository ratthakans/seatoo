"use client";

import { useCallback, useEffect, useState } from "react";
import { RefreshCw, UserMinus, UserPlus, Users } from "lucide-react";
import { label } from "@seatoo/design-tokens";
import { samePhone } from "@seatoo/domain/phone";
import type { User } from "@seatoo/domain/types";
import { useT, useToast } from "@/components/shared/providers";
import { Badge, Button, Card, Field, Input, Modal, Select } from "@/components/shared/ui";
import { apiErrorText, roleLabel } from "@/components/backoffice/status";
import { callApi } from "@/components/backoffice/views/api";
import { ASSIGNABLE_ROLES, normalizePhone, staffInputError, type AssignableRole } from "@/components/backoffice/views/accounts";

/** Roles ops can give from the form (`traveler` = remove access, via its own button). */
const GRANT_ROLES: AssignableRole[] = ASSIGNABLE_ROLES.filter((r) => r !== "traveler");

/**
 * B-1 · Staff & partner accounts (admin): `GET /api/v1/ops/staff` lists everyone with access,
 * `POST /api/v1/ops/staff` creates or changes an account. Admin accounts can't be changed here.
 */
export function StaffAccountsPanel() {
  const { lang, t } = useT();
  const toast = useToast();
  const [staff, setStaff] = useState<User[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [editing, setEditing] = useState<Partial<User> | null>(null);
  const [removing, setRemoving] = useState<User | null>(null);
  const [removeBusy, setRemoveBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const r = await callApi<{ staff: User[] }>("/api/v1/ops/staff");
    setLoading(false);
    if (!r.ok) return setError(r.error);
    setError(null);
    setStaff(r.data.staff ?? []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function removeAccess(u: User) {
    setRemoveBusy(true);
    const r = await callApi<{ user: User }>("/api/v1/ops/staff", { method: "POST", body: { phone: u.phone, role: "traveler" } });
    setRemoveBusy(false);
    if (!r.ok) return toast("error", apiErrorText(r.error, lang));
    toast("success", t(`ถอดสิทธิ์ ${u.name} แล้ว`, `Removed access for ${u.name}`));
    setRemoving(null);
    load();
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
          <Users className="h-4 w-4 text-brand-700" />
          {t("บัญชีทีมงานและพาร์ทเนอร์", "Staff & partner accounts")}
          {staff && <Badge tone="brand">{staff.length}</Badge>}
        </h2>
        <div className="flex gap-2">
          <Button size="sm" onClick={() => setEditing({ role: "pier" })}>
            <UserPlus className="h-4 w-4" />
            {t("เพิ่มบัญชี", "Add account")}
          </Button>
          <Button size="sm" variant="ghost" loading={loading} onClick={load} aria-label={t("รีเฟรช", "Refresh")}>
            <RefreshCw className="h-4 w-4" />
          </Button>
        </div>
      </div>
      <p className="text-xs text-slate-500">
        {t(
          "SEATOO Host และคนขับสมัครเองไม่ได้ — สร้างบัญชีที่นี่ แล้วให้เข้าระบบด้วยเบอร์นี้ใน Partner App หรือ /login",
          "Hosts and drivers can't sign up themselves — create them here, then they sign in with this phone in the Partner App or at /login.",
        )}
      </p>
      {error && <p className="text-sm text-red-700">{apiErrorText(error, lang)}</p>}
      {staff === null && !error ? (
        <p className="text-sm text-slate-500">{t("กำลังโหลด…", "Loading…")}</p>
      ) : (
        <Card className="divide-y divide-slate-100">
          {staff?.map((u) => (
            <div key={u.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm" data-testid="staff-row">
              <div className="min-w-0">
                <p className="font-semibold text-slate-900">{u.name}</p>
                <p className="text-xs text-slate-500">
                  <span className="font-mono">{u.phone}</span>
                  {u.resortSlug ? ` · /r/${u.resortSlug}` : ""}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Badge tone={u.role === "admin" ? "neutral" : u.role === "resort" ? "coral" : "brand"}>{roleLabel(u.role, lang)}</Badge>
                {u.role !== "admin" && (
                  <>
                    <Button size="sm" variant="outline" onClick={() => setEditing(u)}>
                      {t("แก้ไข", "Edit")}
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setRemoving(u)} aria-label={t("ถอดสิทธิ์", "Remove access")}>
                      <UserMinus className="h-4 w-4 text-red-600" />
                    </Button>
                  </>
                )}
              </div>
            </div>
          ))}
        </Card>
      )}

      {editing && (
        <StaffForm
          initial={editing}
          existingStaff={staff ?? []}
          onClose={() => setEditing(null)}
          onSaved={(u) => {
            toast("success", `${u.name} · ${roleLabel(u.role, lang)}`);
            setEditing(null);
            load();
          }}
        />
      )}

      {removing && (
        <Modal open onClose={() => setRemoving(null)} title={t("ถอดสิทธิ์?", "Remove access?")} size="sm">
          <div className="space-y-4 text-sm">
            <p>
              {t(
                `${removing.name} (${removing.phone}) จะเข้า Backoffice / Partner App ไม่ได้อีก บัญชีจะกลายเป็นบัญชีแขก`,
                `${removing.name} (${removing.phone}) will lose Backoffice and Partner App access. The account becomes a guest account.`,
              )}
            </p>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setRemoving(null)}>
                {label("action.back", lang)}
              </Button>
              <Button variant="danger" className="flex-1" loading={removeBusy} onClick={() => removeAccess(removing)}>
                {t("ถอดสิทธิ์", "Remove access")}
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

/** Add a new account or change an existing one's role (same POST). */
function StaffForm({
  initial,
  existingStaff,
  onClose,
  onSaved,
}: {
  initial: Partial<User>;
  existingStaff: User[];
  onClose: () => void;
  onSaved: (u: User) => void;
}) {
  const { lang, t } = useT();
  const isNew = !initial.id;
  const [phone, setPhone] = useState(initial.phone ?? "");
  const [name, setName] = useState(initial.name ?? "");
  const [role, setRole] = useState<AssignableRole>(
    GRANT_ROLES.includes(initial.role as AssignableRole) ? (initial.role as AssignableRole) : "pier",
  );
  const [resortSlug, setResortSlug] = useState(initial.resortSlug ?? "");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const invalid = staffInputError({ phone, role, resortSlug });
    if (invalid) return setError(invalid);
    const cleanPhone = normalizePhone(phone);
    if (isNew) {
      const dup = existingStaff.find((u) => samePhone(u.phone, cleanPhone));
      if (dup) {
        return setError(
          t(
            `เบอร์นี้มีบัญชีทีมงานอยู่แล้ว (${dup.name} · ${roleLabel(dup.role, lang)}) — กดปุ่ม “แก้ไข” ที่รายการเดิมแทน`,
            `This phone already belongs to ${dup.name} (${roleLabel(dup.role, lang)}) — use Edit on that row instead.`,
          ),
        );
      }
    }
    setError(null);
    setSaving(true);
    const r = await callApi<{ user: User }>("/api/v1/ops/staff", {
      method: "POST",
      body: {
        phone: cleanPhone,
        role,
        ...(name.trim() ? { name: name.trim() } : {}),
        ...(role === "resort" ? { resortSlug: resortSlug.trim() } : {}),
      },
    });
    setSaving(false);
    if (!r.ok) return setError(r.error);
    onSaved(r.data.user);
  }

  const fieldError =
    error === "invalid_phone"
      ? apiErrorText(error, lang)
      : error && !["invalid_role", "invalid_resort_slug", "cannot_change_admin"].includes(error) && error.includes(" ")
        ? error
        : undefined;

  return (
    <Modal open onClose={onClose} title={isNew ? t("เพิ่มบัญชี", "Add account") : t(`แก้ไข ${initial.name}`, `Edit ${initial.name}`)}>
      <form onSubmit={save} className="space-y-4">
        <Field label={t("เบอร์โทร (ใช้เข้าระบบ)", "Phone (used to sign in)")} error={fieldError}>
          <Input
            type="tel"
            name="phone"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            readOnly={!isNew}
            placeholder="081-234-5678"
            required
          />
        </Field>
        <Field label={t("ชื่อ", "Name")}>
          <Input name="name" value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label={t("บทบาท", "Role")} error={error === "invalid_role" ? apiErrorText(error, lang) : undefined}>
          <Select name="role" value={role} onChange={(e) => setRole(e.target.value as AssignableRole)}>
            {GRANT_ROLES.map((r) => (
              <option key={r} value={r}>
                {roleLabel(r, lang)}
              </option>
            ))}
          </Select>
        </Field>
        {role === "resort" && (
          <Field
            label={t("ลิงก์รีสอร์ต (slug)", "Resort link (slug)")}
            hint={t("ตัวพิมพ์เล็ก a-z, 0-9 และ -", "Lowercase a-z, 0-9 and -")}
            error={error === "invalid_resort_slug" ? apiErrorText(error, lang) : undefined}
          >
            <Input name="resortSlug" value={resortSlug} onChange={(e) => setResortSlug(e.target.value)} autoCapitalize="none" />
          </Field>
        )}
        {error && !["invalid_phone", "invalid_role", "invalid_resort_slug"].includes(error) && (
          <p className="text-sm text-red-700">{apiErrorText(error, lang)}</p>
        )}
        <div className="flex gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            {label("action.back", lang)}
          </Button>
          <Button type="submit" loading={saving} className="flex-1">
            {label("action.save", lang)}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
