"use client";

import { useState } from "react";
import Link from "next/link";
import { Calendar, Check, CheckCircle2, Clock, Copy, QrCode, UserPlus, Users } from "lucide-react";
import { Experience, Split } from "@seatoo/domain/types";
import { fmtDate, thb } from "@seatoo/domain/format";
import { useT, useToast } from "@/components/shared/providers";
import { Avatar, Badge, Button, Card, Input } from "@/components/shared/ui";

export function SplitClient({ initialSplit, experience }: { initialSplit: Split; experience?: Experience }) {
  const { lang, t, l } = useT();
  const toast = useToast();

  const [split, setSplit] = useState(initialSplit);
  const [copied, setCopied] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  const paid = split.participants.filter((p) => p.paid).length;
  const openSlots = Math.max(0, split.slots - split.participants.length);
  const pct = Math.min(100, Math.round((paid / split.slots) * 100));

  async function copyLink() {
    await navigator.clipboard?.writeText(window.location.href);
    setCopied(true);
    toast("success", t("คัดลอกลิงก์แล้ว", "Link copied"));
    setTimeout(() => setCopied(false), 2000);
  }

  async function payExisting(participantId: string) {
    setBusy(participantId);
    try {
      const res = await fetch(`/api/splits/${split.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ participantId }),
      });
      if (res.ok) {
        const d = await res.json();
        setSplit(d.split);
        toast("success", t("ชำระยอดส่วนของคุณเรียบร้อย", "Your share is paid"));
      }
    } finally {
      setBusy(null);
    }
  }

  async function joinAndPay(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy("join");
    try {
      const res = await fetch(`/api/splits/${split.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, phone }),
      });
      if (res.ok) {
        const d = await res.json();
        setSplit(d.split);
        setName("");
        setPhone("");
        toast("success", t("เข้าร่วมและชำระเงินเรียบร้อย", "Joined and paid your share"));
      }
    } finally {
      setBusy(null);
    }
  }

  return (
    <Card className="overflow-hidden">
      <div className="bg-brand-800 p-6 text-white">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge tone="brand" className="bg-white/15 text-white">
            <Users className="h-3.5 w-3.5" /> {t("หารค่าเรือ", "Split payment")} · {split.id}
          </Badge>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={`https://social-plugins.line.me/lineit/share?url=${encodeURIComponent(
                typeof window !== "undefined" ? window.location.href : `https://seatoo.co/split/${split.id}`,
              )}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#06C755] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90"
            >
              {t("แชร์ลง LINE", "Share to LINE")}
            </a>
            <a
              href={`https://wa.me/?text=${encodeURIComponent(
                `Join our Koh Lipe boat charter (${thb(split.perPerson)}/person): ${
                  typeof window !== "undefined" ? window.location.href : `https://seatoo.co/split/${split.id}`
                }`,
              )}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#25D366] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90"
            >
              WhatsApp
            </a>
            <button
              type="button"
              onClick={copyLink}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white/15 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/25"
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? t("คัดลอกแล้ว", "Copied") : t("คัดลอกลิงก์", "Copy link")}
            </button>
          </div>
        </div>
        <h1 className="mt-3 text-xl font-bold sm:text-2xl">{experience ? l(experience.title) : split.experienceSlug}</h1>
        <div className="mt-2 flex flex-wrap gap-4 text-xs text-brand-100">
          <span className="inline-flex items-center gap-1">
            <Calendar className="h-3.5 w-3.5" /> {fmtDate(split.date, lang)}
          </span>
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" /> {split.time}
          </span>
          <span>
            {t("สร้างโดย", "Organized by")} {split.organizer}
          </span>
        </div>
      </div>

      <div className="p-6 space-y-6">
        <div className="flex items-center justify-between rounded-xl bg-slate-50 p-4">
          <div>
            <p className="text-xs text-slate-500">{t("ค่าเรือเต็มลำ", "Full charter")}</p>
            <p className="text-base font-semibold text-slate-400 line-through tabular">{thb(split.total)}</p>
          </div>
          <div className="text-right">
            <p className="text-xs font-semibold text-brand-700">{t(`หาร ${split.slots} คน`, `Split ${split.slots} ways`)}</p>
            <p className="text-2xl font-bold text-slate-900 tabular">
              {thb(split.perPerson)} <span className="text-xs font-normal text-slate-500">/{t("คน", "ea")}</span>
            </p>
          </div>
        </div>

        <div>
          <div className="mb-1.5 flex justify-between text-xs font-semibold">
            <span className="text-slate-700">{t(`ชำระแล้ว ${paid}/${split.slots} คน`, `${paid} of ${split.slots} paid`)}</span>
            <span className="text-brand-700 tabular">{pct}%</span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
            <div className="h-full rounded-full bg-brand-700 transition-all" style={{ width: `${pct}%` }} />
          </div>
        </div>

        <div className="space-y-2.5">
          {split.participants.map((p) => (
            <div key={p.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3.5">
              <div className="flex items-center gap-3">
                <Avatar name={p.name} />
                <div>
                  <p className="text-sm font-semibold text-slate-900">{p.name}</p>
                  <p className="text-xs text-slate-500 tabular">{thb(p.amount)}</p>
                </div>
              </div>
              {p.paid ? (
                <Badge tone="success">
                  <CheckCircle2 className="h-3.5 w-3.5" /> {t("จ่ายแล้ว", "Paid")}
                </Badge>
              ) : (
                <Button size="sm" variant="accent" loading={busy === p.id} onClick={() => payExisting(p.id)}>
                  <QrCode className="h-3.5 w-3.5" />
                  {t("จ่ายส่วนนี้", "Pay share")}
                </Button>
              )}
            </div>
          ))}
        </div>

        {openSlots > 0 && (
          <form onSubmit={joinAndPay} className="rounded-xl border border-dashed border-brand-300 bg-brand-50/40 p-4 space-y-3">
            <p className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <UserPlus className="h-4 w-4 text-brand-700" />
              {t(
                `ว่างอีก ${openSlots} ที่ — เข้าร่วมและจ่ายส่วนของคุณ`,
                `${openSlots} open spot${openSlots > 1 ? "s" : ""} — join & pay your share`,
              )}
            </p>
            <div className="grid gap-2.5 sm:grid-cols-2">
              <Input required value={name} onChange={(e) => setName(e.target.value)} placeholder={t("ชื่อของคุณ *", "Your name *")} />
              <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder={t("เบอร์โทรศัพท์", "Phone number")} />
            </div>
            <Button type="submit" variant="primary" block loading={busy === "join"}>
              {t(`เข้าร่วม & ชำระ ${thb(split.perPerson)}`, `Join & pay ${thb(split.perPerson)}`)}
            </Button>
          </form>
        )}

        <div className="rounded-xl bg-[#f8f6f1] border border-[#e7e2d8] p-3.5 text-xs text-neutral-600">
          {t(
            "กติกาการหารค่าเรือ: เพื่อนทุกคนควรชำระส่วนของตัวเองให้ครบก่อนออกเดินทางอย่างน้อย 24 ชม. หากไม่ครบสามารถจ่ายส่วนต่างหรือเปลี่ยนเป็นทริปจอยได้โดยไม่มีค่าปรับ",
            "Split policy: All shares should be settled at least 24 hours before departure. Unfilled spots can be covered by the organizer or switched to a shared trip free of charge.",
          )}
        </div>

        <div className="text-center">
          <Link href={`/trips/${split.tripCode}`} className="text-xs font-semibold text-brand-700 hover:underline">
            {t("ดูรายละเอียด E-Ticket ของทริปนี้ →", "View trip E-Ticket →")}
          </Link>
        </div>
      </div>
    </Card>
  );
}
