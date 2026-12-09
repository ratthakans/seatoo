"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CreditCard, Lock, QrCode } from "lucide-react";
import { thb } from "@seatoo/domain/format";
import { useT } from "@/components/shared/providers";
import { Button } from "@/components/shared/ui";
import { ApiError, conciergeApi, type PayMethod } from "./concierge-api";
import { HoldCountdown } from "./hold-countdown";
import { payFailureText, payOutcome } from "./pay-outcome";
import { payErrorView } from "./ticket-rules";

/**
 * Pay a pending concierge booking with Stripe Checkout (W-8). No card form here: the API returns a
 * `checkoutUrl` on Stripe's hosted page (card + 3-D Secure, or PromptPay QR) and we send the browser
 * there. Stripe brings the guest back to /booking/:code. In sandbox the API confirms immediately.
 */
export function ConciergePay({
  code,
  total,
  holdExpiresAt,
  holdSecondsLeft,
  syncKey,
  guestKey,
  onPaid,
  onHoldExpired,
}: {
  code: string;
  total: number;
  /** R-22: the payment deadline from the API — fallback for the countdown when `holdSecondsLeft` is missing. */
  holdExpiresAt?: string;
  /** A2: seconds left to pay, from the server clock — the countdown above the pay buttons. */
  holdSecondsLeft?: number;
  /** Changes on every refetch of the booking, so the countdown re-syncs. */
  syncKey?: unknown;
  /** R-18 / A2: proof sent with `/pay` (`X-Booking-Key`) when this browser has it. */
  guestKey?: string;
  onPaid: () => void;
  onHoldExpired?: () => void;
}) {
  const { t, lang } = useT();
  const [busy, setBusy] = useState<PayMethod | null>(null);
  const [redirecting, setRedirecting] = useState(false);
  const [error, setError] = useState("");
  // A2 `owner_only`: show how to prove it's you; `pay_in_progress`: keep the buttons off for a few seconds.
  const [signInHint, setSignInHint] = useState(false);
  const [coolingDown, setCoolingDown] = useState(false);
  const cooldown = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(cooldown.current), []);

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
    setSignInHint(false);
    setBusy(method);
    try {
      const outcome = payOutcome(await conciergeApi.pay(code, { method }, guestKey));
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
      const view = payErrorView(e instanceof ApiError ? e.code : "server_error", lang);
      setError(view.text);
      setSignInHint(view.signInHint);
      if (view.retryAfterMs > 0) {
        setCoolingDown(true);
        window.clearTimeout(cooldown.current);
        cooldown.current = window.setTimeout(() => setCoolingDown(false), view.retryAfterMs);
      }
    }
  }

  const disabled = busy !== null || coolingDown;

  return (
    <div className="space-y-3">
      <HoldCountdown secondsLeft={holdSecondsLeft} expiresAt={holdExpiresAt} syncKey={syncKey} onExpired={onHoldExpired} />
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
        <div role="alert" className="space-y-1 rounded-xl bg-red-50 p-3 text-sm text-red-700">
          <p>{error}</p>
          {signInHint && (
            <p className="text-xs">
              <Link href={`/login?next=${encodeURIComponent(`/booking/${code}`)}`} className="font-semibold underline">
                {t("เข้าสู่ระบบด้วยเบอร์ที่ใช้จอง", "Sign in with the phone you booked with")}
              </Link>
            </p>
          )}
        </div>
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
