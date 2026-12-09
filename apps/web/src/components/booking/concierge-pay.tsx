"use client";

import { useEffect, useState } from "react";
import { CreditCard, Lock, QrCode } from "lucide-react";
import { thb } from "@seatoo/domain/format";
import { useT } from "@/components/shared/providers";
import { Button } from "@/components/shared/ui";
import { ApiError, conciergeApi, errorText, type PayMethod } from "./concierge-api";
import { HoldCountdown } from "./hold-countdown";
import { payFailureText, payOutcome } from "./pay-outcome";

/**
 * Pay a pending concierge booking with Stripe Checkout (W-8). No card form here: the API returns a
 * `checkoutUrl` on Stripe's hosted page (card + 3-D Secure, or PromptPay QR) and we send the browser
 * there. Stripe brings the guest back to /booking/:code. In sandbox the API confirms immediately.
 */
export function ConciergePay({
  code,
  total,
  holdExpiresAt,
  onPaid,
  onHoldExpired,
}: {
  code: string;
  total: number;
  /** R-22: the payment deadline from the API — shown as a countdown above the pay buttons. */
  holdExpiresAt?: string;
  onPaid: () => void;
  onHoldExpired?: () => void;
}) {
  const { t, lang } = useT();
  const [busy, setBusy] = useState<PayMethod | null>(null);
  const [redirecting, setRedirecting] = useState(false);
  const [error, setError] = useState("");

  // Back button from Stripe can restore this page from the bfcache with the busy state still on.
  useEffect(() => {
    const onShow = (e: PageTransitionEvent) => {
      if (e.persisted) {
        setBusy(null);
        setRedirecting(false);
      }
    };
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, []);

  async function pay(method: PayMethod) {
    setError("");
    setBusy(method);
    try {
      const outcome = payOutcome(await conciergeApi.pay(code, { method }));
      if (outcome.kind === "redirect") {
        setRedirecting(true);
        window.location.assign(outcome.url);
        return; // stay busy while the browser leaves for Stripe
      }
      setBusy(null);
      if (outcome.kind === "paid") {
        onPaid();
        return;
      }
      // R-22: `previous_checkout_open` → token words; Stripe's own sentence otherwise.
      setError(payFailureText(outcome.message, lang));
    } catch (e) {
      setBusy(null);
      setError(errorText(e instanceof ApiError ? e.code : "server_error", lang));
    }
  }

  const disabled = busy !== null;

  return (
    <div className="space-y-3">
      <HoldCountdown expiresAt={holdExpiresAt} onExpired={onHoldExpired} />
      <Button
        variant="accent"
        size="lg"
        block
        loading={busy === "card"}
        disabled={disabled}
        onClick={() => pay("card")}
        data-pay-method="card"
      >
        <CreditCard className="h-4 w-4" />
        {t(`ชำระด้วยบัตร ${thb(total)}`, `Pay by card ${thb(total)}`)}
      </Button>
      <p className="-mt-1 text-center text-xs text-slate-500">
        {t("บัตรเครดิต/เดบิต Visa, Mastercard, JCB และอื่น ๆ", "Credit/debit card: Visa, Mastercard, JCB and more")}
      </p>

      <Button
        variant="secondary"
        size="lg"
        block
        loading={busy === "promptpay"}
        disabled={disabled}
        onClick={() => pay("promptpay")}
        data-pay-method="promptpay"
      >
        <QrCode className="h-4 w-4" />
        {t(`ชำระด้วย PromptPay ${thb(total)}`, `Pay with PromptPay ${thb(total)}`)}
      </Button>
      <p className="-mt-1 text-center text-xs text-slate-500">{t("สแกน QR จากแอปธนาคารไทย", "Scan a QR code with any Thai banking app")}</p>

      {redirecting && (
        <p role="status" className="rounded-xl bg-brand-50 p-3 text-center text-sm text-brand-800">
          {t("กำลังพาคุณไปยังหน้าชำระเงินที่ปลอดภัยของ Stripe…", "Taking you to Stripe's secure payment page…")}
        </p>
      )}
      {error && (
        <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}

      <p className="flex items-center justify-center gap-1.5 text-center text-[11px] text-slate-500">
        <Lock className="h-3 w-3" />
        {t(
          "คุณจะชำระเงินบนหน้าที่ปลอดภัยของ Stripe · SEATOO ไม่เห็นและไม่เก็บเลขบัตรของคุณ",
          "You'll pay on Stripe's secure page · SEATOO never sees or stores your card number",
        )}
      </p>
    </div>
  );
}
