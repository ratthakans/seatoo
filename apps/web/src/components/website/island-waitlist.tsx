"use client";

import { useState, type FormEvent } from "react";
import { CheckCircle2 } from "lucide-react";
import { errorText } from "@seatoo/design-tokens";
import type { RouteId } from "@seatoo/domain/routes";
import { useT } from "@/components/shared/providers";
import { Button, Input } from "@/components/shared/ui";

/** Body for POST /api/v1/waitlist (see app/api/v1/waitlist/route.ts). Pure, tested in islands.test.ts. */
export function waitlistBody(route: RouteId, contact: string, lang: "th" | "en", honeypot = "") {
  const raw = contact.trim();
  const isEmail = raw.includes("@");
  return {
    route,
    email: isEmail ? raw : undefined,
    phone: isEmail ? undefined : raw,
    lang,
    consent: true as const,
    source: "website_island_page",
    website: honeypot,
  };
}

/**
 * W-2: "tell me when this island opens" for a `soon` island. Posts to the existing waitlist API.
 * The server decides whether the island takes sign-ups (409 for live / info islands).
 */
export function IslandWaitlist({ route, islandName }: { route: RouteId; islandName: string }) {
  const { lang, t } = useT();
  const [contact, setContact] = useState("");
  const [consent, setConsent] = useState(false);
  const [honeypot, setHoneypot] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!contact.trim()) {
      setError(t("กรอกอีเมล หรือเบอร์โทร / WhatsApp", "Enter your email, or phone / WhatsApp number"));
      return;
    }
    if (!consent) {
      setError(t("กรุณายอมรับให้เราติดต่อกลับ", "Please agree that we may contact you"));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/v1/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(waitlistBody(route, contact, lang, honeypot)),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        setError(errorText(body.error, lang));
        return;
      }
      setDone(true);
      setContact("");
    } catch {
      setError(errorText("network", lang));
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <div data-testid="island-waitlist" role="status" className="flex items-start gap-2 rounded-xl bg-brand-50 p-4 text-sm text-brand-800">
        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
        <p>{t(`ลงชื่อแล้ว เราจะแจ้งคุณเมื่อ${islandName}เปิดจอง`, `You're on the list. We'll tell you when ${islandName} opens.`)}</p>
      </div>
    );
  }

  return (
    <form data-testid="island-waitlist" onSubmit={submit} className="space-y-4" noValidate>
      <div>
        <label htmlFor="waitlist-contact" className="mb-2 block text-sm font-semibold text-slate-800">
          {t("แจ้งเตือนเมื่อเปิดจอง", "Tell me when it opens")}
        </label>
        <Input
          id="waitlist-contact"
          name="contact"
          value={contact}
          onChange={(e) => setContact(e.target.value)}
          placeholder={t("อีเมล หรือเบอร์โทร / WhatsApp", "Email, or phone / WhatsApp")}
          autoComplete="email"
          invalid={Boolean(error)}
        />
      </div>
      {/* Honeypot: hidden from people, bots fill it in. */}
      <input
        type="text"
        name="website"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden
        className="hidden"
        value={honeypot}
        onChange={(e) => setHoneypot(e.target.value)}
      />
      <label className="flex items-start gap-2 text-sm text-slate-600">
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-1 h-4 w-4 shrink-0" />
        <span>
          {t(
            `ยินยอมให้ SEATOO ติดต่อเรื่องการเปิดจอง${islandName} (ดูนโยบายความเป็นส่วนตัว)`,
            `SEATOO may contact me about ${islandName} opening (see our privacy policy)`,
          )}
        </span>
      </label>
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
      <Button type="submit" variant="primary" block loading={busy}>
        {t("แจ้งเตือนฉัน", "Notify me")}
      </Button>
    </form>
  );
}
