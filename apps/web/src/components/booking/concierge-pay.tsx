"use client";

import { useEffect, useRef, useState } from "react";
import { CreditCard, Lock, QrCode } from "lucide-react";
import { thb } from "@seatoo/domain/format";
import { useT } from "@/components/shared/providers";
import { Button, Field, Input, Segmented } from "@/components/shared/ui";
import { ApiError, conciergeApi, errorText } from "./concierge-api";

const OMISE_PUBLIC_KEY = process.env.NEXT_PUBLIC_OMISE_PUBLIC_KEY || "";
const OMISE_JS = "https://cdn.omise.co/omise.js";

type OmiseCardInput = { name: string; number: string; expiration_month: number; expiration_year: number; security_code: string };
type OmiseGlobal = {
  setPublicKey: (key: string) => void;
  createToken: (type: "card", card: OmiseCardInput, cb: (status: number, res: { id?: string; message?: string }) => void) => void;
};

function loadOmise(): Promise<OmiseGlobal> {
  const w = window as unknown as { Omise?: OmiseGlobal };
  if (w.Omise) return Promise.resolve(w.Omise);
  return new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = OMISE_JS;
    s.async = true;
    s.onload = () => (w.Omise ? resolve(w.Omise) : reject(new Error("omise_missing")));
    s.onerror = () => reject(new Error("omise_load_failed"));
    document.head.appendChild(s);
  });
}

/** Card details stay in the browser: Omise.js turns them into a one-time `tokn_…`. */
async function tokenizeCard(card: OmiseCardInput): Promise<string> {
  const omise = await loadOmise();
  omise.setPublicKey(OMISE_PUBLIC_KEY);
  return new Promise((resolve, reject) => {
    omise.createToken("card", card, (status, res) => {
      if (status === 200 && res.id) resolve(res.id);
      else reject(new Error(res.message || "card_rejected"));
    });
  });
}

/**
 * Pay a pending concierge booking. Works with Omise (card token / PromptPay QR) and in sandbox
 * (no Omise key → the API confirms immediately).
 */
export function ConciergePay({ code, total, onPaid }: { code: string; total: number; onPaid: () => void }) {
  const { t, lang } = useT();
  const [method, setMethod] = useState<"card" | "promptpay">("card");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [qr, setQr] = useState<string | null>(null);
  const [card, setCard] = useState({ name: "", number: "", exp: "", cvc: "" });
  const paidRef = useRef(false);

  // PromptPay: wait for the webhook to confirm the booking.
  useEffect(() => {
    if (!qr) return;
    const id = window.setInterval(async () => {
      try {
        const { booking } = await conciergeApi.booking(code);
        if (booking.status !== "pending_payment" && !paidRef.current) {
          paidRef.current = true;
          onPaid();
        }
      } catch {
        /* keep polling */
      }
    }, 4000);
    return () => window.clearInterval(id);
  }, [qr, code, onPaid]);

  async function pay() {
    setError("");
    setBusy(true);
    try {
      let body: { method: "card"; cardToken?: string } | { method: "promptpay" } = { method };
      if (method === "card" && OMISE_PUBLIC_KEY) {
        const [mm, yy] = card.exp.split("/").map((s) => s.trim());
        const month = Number(mm);
        const year = Number(yy?.length === 2 ? `20${yy}` : yy);
        if (!card.name.trim() || card.number.replace(/\D/g, "").length < 12 || !month || month > 12 || !year || card.cvc.length < 3) {
          setError(t("กรุณากรอกข้อมูลบัตรให้ครบ", "Please complete the card details."));
          return;
        }
        try {
          const cardToken = await tokenizeCard({
            name: card.name.trim(),
            number: card.number.replace(/\D/g, ""),
            expiration_month: month,
            expiration_year: year,
            security_code: card.cvc,
          });
          body = { method: "card", cardToken };
        } catch (e) {
          setError(
            e instanceof Error && e.message && !e.message.startsWith("omise_")
              ? e.message
              : t("ตรวจสอบบัตรไม่สำเร็จ กรุณาลองใหม่", "We couldn't verify the card. Please try again."),
          );
          return;
        }
      }
      const r = await conciergeApi.pay(code, body);
      if (r.authorizeUri) {
        window.location.href = r.authorizeUri; // 3-D Secure; Omise returns the guest to /booking/:code
        return;
      }
      if (r.status === "successful") {
        paidRef.current = true;
        onPaid();
        return;
      }
      if (r.status === "pending" && r.qrImageUrl) {
        setQr(r.qrImageUrl);
        return;
      }
      setError(r.failureMessage || t("ชำระเงินไม่สำเร็จ กรุณาลองใหม่หรือใช้วิธีอื่น", "Payment failed. Please try again or use another method."));
    } catch (e) {
      setError(errorText(e instanceof ApiError ? e.code : "server_error", lang));
    } finally {
      setBusy(false);
    }
  }

  if (qr) {
    return (
      <div className="space-y-3 text-center">
        <p className="text-sm font-semibold text-slate-900">{t("สแกนเพื่อชำระด้วย PromptPay", "Scan to pay with PromptPay")}</p>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={qr} alt="PromptPay QR" className="mx-auto h-60 w-60 rounded-xl border border-slate-200 bg-white p-2" />
        <p className="text-2xl font-bold tabular text-slate-900">{thb(total)}</p>
        <p className="text-xs text-slate-500">
          {t("หน้านี้จะอัปเดตอัตโนมัติเมื่อได้รับเงิน", "This page updates automatically once the payment arrives.")}
        </p>
        <Button variant="ghost" size="sm" onClick={() => setQr(null)}>
          {t("เปลี่ยนวิธีชำระเงิน", "Use another method")}
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <Segmented
        value={method}
        onChange={setMethod}
        className="w-full"
        options={[
          { value: "card", label: t("บัตรเครดิต/เดบิต", "Card") },
          { value: "promptpay", label: "PromptPay" },
        ]}
      />

      {method === "card" && OMISE_PUBLIC_KEY && (
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Field label={t("ชื่อบนบัตร", "Name on card")}>
              <Input autoComplete="cc-name" value={card.name} onChange={(e) => setCard({ ...card, name: e.target.value })} />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field label={t("หมายเลขบัตร", "Card number")}>
              <Input
                inputMode="numeric"
                autoComplete="cc-number"
                placeholder="4242 4242 4242 4242"
                value={card.number}
                onChange={(e) => setCard({ ...card, number: e.target.value.replace(/[^\d ]/g, "").slice(0, 23) })}
              />
            </Field>
          </div>
          <Field label={t("วันหมดอายุ (ดด/ปป)", "Expiry (MM/YY)")}>
            <Input
              inputMode="numeric"
              autoComplete="cc-exp"
              placeholder="MM/YY"
              value={card.exp}
              onChange={(e) => setCard({ ...card, exp: e.target.value.slice(0, 7) })}
            />
          </Field>
          <Field label="CVC">
            <Input
              inputMode="numeric"
              autoComplete="cc-csc"
              value={card.cvc}
              onChange={(e) => setCard({ ...card, cvc: e.target.value.replace(/\D/g, "").slice(0, 4) })}
            />
          </Field>
        </div>
      )}

      {method === "card" && !OMISE_PUBLIC_KEY && (
        <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-800">
          {t(
            "โหมดทดสอบ: ยังไม่ได้ตั้งค่า Omise ระบบจะยืนยันการชำระเงินทันทีโดยไม่ตัดบัตร",
            "Test mode: Omise isn't configured, so the payment is confirmed without charging a card.",
          )}
        </p>
      )}
      {method === "promptpay" && (
        <p className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
          {t("เราจะแสดง QR ให้สแกนจากแอปธนาคารไทย", "We'll show a QR code to scan with any Thai banking app.")}
        </p>
      )}

      {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      <Button variant="accent" size="lg" block loading={busy} onClick={pay}>
        <Lock className="h-4 w-4" />
        {method === "card" ? <CreditCard className="h-4 w-4" /> : <QrCode className="h-4 w-4" />}
        {t(`ชำระ ${thb(total)}`, `Pay ${thb(total)}`)}
      </Button>
      <p className="text-center text-[11px] text-slate-500">
        {t("ชำระผ่าน Omise · เราไม่เก็บเลขบัตรของคุณ", "Secured by Omise · we never store your card number")}
      </p>
    </div>
  );
}
