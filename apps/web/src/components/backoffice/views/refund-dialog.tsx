"use client";

import { useState } from "react";
import { AlertTriangle } from "lucide-react";
import { label } from "@seatoo/design-tokens";
import type { ConciergeBooking } from "@seatoo/domain/concierge";
import { thb } from "@seatoo/domain/format";
import { useT, useToast } from "@/components/shared/providers";
import { Button, Field, Input, Modal } from "@/components/shared/ui";
import { apiErrorText } from "@/components/backoffice/status";
import { checkRefundAmount, postRefund, refundBody } from "@/components/backoffice/refund";

/**
 * P-20 · Confirm step before POST /api/v1/ops/bookings/{code}/refund (admin).
 * `editable`: admin may type a smaller amount and a reason (Bookings tab); otherwise it is a full
 * refund (Refunds-due tab). Errors come from the API code via `apiErrorText`; nothing here decides
 * whether a refund is allowed — the server does.
 */
export function RefundDialog({
  booking: b,
  editable = false,
  onClose,
  onRefunded,
}: {
  booking: ConciergeBooking;
  editable?: boolean;
  onClose: () => void;
  onRefunded: (booking: ConciergeBooking) => void;
}) {
  const { lang, t } = useT();
  const toast = useToast();
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const total = b.quote.total;
  const check = checkRefundAmount(editable ? amount : "", total);
  const shownAmount = check.ok ? check.amountThb : null;

  async function submit() {
    if (!check.ok) return setError(check.error);
    setBusy(true);
    setError(null);
    const r = await postRefund(b.code, refundBody(check, editable ? reason : ""));
    setBusy(false);
    if (!r.ok) return setError(r.error);
    toast("success", `${b.code} · ${label("booking.refunded", lang)} ${thb(r.data.booking.payment?.refund?.amountThb ?? check.amountThb)}`);
    onRefunded(r.data.booking);
  }

  return (
    <Modal open onClose={busy ? () => {} : onClose} title={t("คืนเงินให้ลูกค้า?", "Refund the guest?")} size="sm">
      <div className="space-y-4 text-sm" data-testid="refund-dialog">
        <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 rounded-xl bg-slate-50 p-3">
          <dt className="text-slate-500">{t("รหัสการจอง", "Booking")}</dt>
          <dd className="font-mono font-semibold text-slate-900">{b.code}</dd>
          <dt className="text-slate-500">{t("ลูกค้า", "Guest")}</dt>
          <dd className="font-medium text-slate-900">{b.contact.name}</dd>
          <dt className="text-slate-500">{t("ยอดที่ชำระ", "Paid")}</dt>
          <dd className="tabular text-slate-900">{thb(total)}</dd>
        </dl>

        {editable && (
          <>
            <Field
              label={t("ยอดที่คืน (บาท)", "Amount to refund (THB)")}
              hint={t(`เว้นว่าง = คืนเต็มจำนวน ${thb(total)}`, `Leave empty for the full ${thb(total)}`)}
              error={amount && !check.ok ? apiErrorText("invalid_amount", lang) : undefined}
            >
              <Input
                name="amountThb"
                inputMode="decimal"
                value={amount}
                onChange={(e) => {
                  setAmount(e.target.value);
                  setError(null);
                }}
                placeholder={String(total)}
                invalid={Boolean(amount) && !check.ok}
              />
            </Field>
            <Field label={t("เหตุผล (ไม่บังคับ)", "Reason (optional)")}>
              <Input name="reason" value={reason} maxLength={500} onChange={(e) => setReason(e.target.value)} />
            </Field>
          </>
        )}

        <p className="flex items-start gap-2 rounded-xl bg-red-50 p-3 text-red-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
          <span>
            {shownAmount !== null && (
              <strong className="tabular">
                {t(`คืน ${thb(shownAmount)} ให้ ${b.contact.name}`, `Refund ${thb(shownAmount)} to ${b.contact.name}`)}
                {" · "}
              </strong>
            )}
            {t("ทำย้อนกลับไม่ได้", "This can't be undone.")}{" "}
            {check.ok && check.full && (b.status === "confirmed" || b.status === "pending_payment")
              ? t("การจองจะถูกยกเลิกและที่นั่งจะว่าง", "The booking will be cancelled and the seats freed.")
              : null}
          </span>
        </p>

        {error && (
          <p role="alert" className="text-red-700">
            {apiErrorText(error, lang)}
          </p>
        )}

        <div className="flex gap-2">
          <Button variant="outline" onClick={onClose} disabled={busy}>
            {label("action.back", lang)}
          </Button>
          <Button variant="danger" className="flex-1" loading={busy} disabled={!check.ok} onClick={submit}>
            {shownAmount !== null
              ? t(`ยืนยันคืนเงิน ${thb(shownAmount)}`, `Confirm refund ${thb(shownAmount)}`)
              : label("action.confirm", lang)}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
