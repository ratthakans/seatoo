"use client";

import { useState } from "react";
import { Ship } from "lucide-react";
import { label } from "@seatoo/design-tokens";
import { useT } from "@/components/shared/providers";
import { Button, Card, Field, Input } from "@/components/shared/ui";
import { keepWords } from "@/components/website/keep-words";
import { ApiError, conciergeApi, errorText, type GuestBooking } from "./concierge-api";
import { ReturnBoatPicker, type ReturnBoatChoice } from "./return-boat-picker";
import { isReturnBoat } from "./return-boat";

/**
 * Ticket page (B-2): pick or change the boat home from Koh Lipe.
 * Proof (R-18) is the guest key this browser holds (own booking, WhatsApp/email link, signed-in owner);
 * without one the guest types the contact phone (here, or once in the ticket's masked notice → `proofPhone`).
 * The API decides.
 */
export function ReturnBoatCard({
  booking: b,
  guestKey,
  proofPhone,
  onSaved,
}: {
  booking: GuestBooking;
  guestKey?: string;
  /** A2: the phone already typed in the ticket's masked notice — no need to ask again. */
  proofPhone?: string;
  onSaved: (booking: GuestBooking) => void;
}) {
  const { t, lang } = useT();
  const [editing, setEditing] = useState(!b.returnBoat);
  const [boat, setBoat] = useState<ReturnBoatChoice>(isReturnBoat(b.returnBoat) ? b.returnBoat : "");
  const [phone, setPhone] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!boat) {
      setError(errorText("invalid_return_boat", lang));
      return;
    }
    setSaving(true);
    setError("");
    try {
      const { booking } = await conciergeApi.setReturnBoat(
        b.code,
        guestKey ? { returnBoat: boat, key: guestKey } : { returnBoat: boat, phone: (proofPhone || phone).trim() || undefined },
      );
      onSaved(booking);
      setEditing(false);
      setPhone("");
    } catch (err) {
      setError(errorText(err instanceof ApiError ? err.code : "server_error", lang));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card className="space-y-4 p-5 sm:p-6" data-return-boat-card>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id="return-boat-title" className="flex items-center gap-2 font-semibold text-slate-900">
            <Ship className="h-4 w-4 shrink-0 text-brand-700" />{" "}
            <span>{keepWords(t("รอบเรือขากลับจากเกาะหลีเป๊ะ", "Your boat back from Koh Lipe"))}</span>
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            {b.returnBoat
              ? t(
                  `คุณเลือกเรือ ${b.returnBoat} แล้ว รถของเราจะรอรับที่ท่าเรือปากบารา`,
                  `You're on the ${b.returnBoat} boat. Our van meets it at Pak Bara.`,
                )
              : t(
                  "ยังไม่ได้เลือก เลือกรอบที่ทันเที่ยวบินขากลับของคุณ เพื่อให้รถรอรับที่ท่าเรือปากบารา",
                  "Not chosen yet. Pick the boat that makes your flight home so our van can meet it at Pak Bara.",
                )}
          </p>
        </div>
        {!editing && (
          <Button variant="outline" size="sm" className="shrink-0" onClick={() => setEditing(true)}>
            {t("เปลี่ยน", "Change")}
          </Button>
        )}
      </div>

      {editing && (
        <form onSubmit={save} className="space-y-4">
          <ReturnBoatPicker value={boat} onChange={setBoat} labelledBy="return-boat-title" />
          {!guestKey && !proofPhone && (
            <Field label={t("เบอร์โทรที่ใช้จอง", "Phone number you booked with")} hint={t("ใช้ยืนยันว่าเป็นผู้จอง", "So we know it's you.")}>
              <Input
                type="tel"
                autoComplete="tel"
                name="return-boat-phone"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </Field>
          )}
          {error && (
            <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
              {error}
            </p>
          )}
          <div className="flex flex-col-reverse gap-3 sm:flex-row">
            {b.returnBoat && (
              <Button
                type="button"
                variant="outline"
                className="sm:min-w-[8.5rem]"
                onClick={() => {
                  setEditing(false);
                  setError("");
                  setBoat(isReturnBoat(b.returnBoat) ? b.returnBoat : "");
                }}
              >
                {label("action.close", lang)}
              </Button>
            )}
            <Button type="submit" block loading={saving} disabled={!boat}>
              {label("action.save", lang)}
            </Button>
          </div>
        </form>
      )}
    </Card>
  );
}
