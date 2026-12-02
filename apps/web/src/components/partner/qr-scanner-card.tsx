"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, QrCode } from "lucide-react";
import { Trip, TripLeg } from "@seatoo/domain/types";
import { useT, useToast } from "@/components/shared/providers";
import { Button, Card, Input } from "@/components/shared/ui";

export function QrScannerCard({
  partnerId,
  defaultCode = "",
  title,
  subtitle,
  onScanned,
}: {
  partnerId?: string;
  defaultCode?: string;
  title: string;
  subtitle: string;
  onScanned?: (trip: Trip, leg: TripLeg) => void;
}) {
  const { t, l } = useT();
  const toast = useToast();

  const [code, setCode] = useState(defaultCode);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; msg: string } | null>(null);
  const [camActive, setCamActive] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((tr) => tr.stop());
    };
  }, []);

  async function verify(raw: string) {
    if (!raw.trim()) return;
    setBusy(true);
    setResult(null);
    try {
      const res = await fetch("/api/partner", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "scan", code: raw, partnerId }),
      });
      const d = await res.json();
      if (!res.ok) {
        setResult({
          ok: false,
          msg:
            d.error === "ticket_not_found"
              ? t("ไม่พบรหัสตั๋วนี้ในระบบ", "Ticket code not found")
              : d.error === "no_job_for_partner"
              ? t("ไม่มีคิวที่ค้างอยู่ในส่วนของคุณสำหรับตั๋วนี้", "No pending leg for your role on this ticket")
              : t("ไม่สามารถเช็คอินตั๋วนี้ได้", "Ticket cannot be checked in"),
        });
        return;
      }
      setResult({
        ok: true,
        msg: `${d.trip.code} (${d.trip.contact.name}) · ${l(d.leg.title)} → ${d.leg.status === "completed" ? t("เสร็จสิ้น", "Completed") : t("เช็คอินแล้ว", "Checked in")}`,
      });
      toast("success", t("สแกนตั๋วสำเร็จ", "Ticket verified"));
      onScanned?.(d.trip, d.leg);
    } finally {
      setBusy(false);
    }
  }

  async function startCamera() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      streamRef.current = stream;
      setCamActive(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 50);
      if ("BarcodeDetector" in window) {
        // @ts-expect-error native browser API
        const detector = new window.BarcodeDetector({ formats: ["qr_code"] });
        const tick = async () => {
          if (!streamRef.current || !videoRef.current) return;
          try {
            const found = await detector.detect(videoRef.current);
            if (found.length > 0 && found[0].rawValue) {
              stopCamera();
              setCode(found[0].rawValue);
              verify(found[0].rawValue);
              return;
            }
          } catch {
            /* ignore */
          }
          requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }
    } catch {
      toast("error", t("ไม่สามารถเปิดกล้องได้ กรุณากรอกรหัสตั๋ว", "Camera unavailable — enter ticket code"));
    }
  }

  function stopCamera() {
    streamRef.current?.getTracks().forEach((tr) => tr.stop());
    streamRef.current = null;
    setCamActive(false);
  }

  return (
    <Card className="mx-auto max-w-lg p-6 space-y-5">
      <div>
        <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
          <QrCode className="h-5 w-5 text-brand-700" />
          {title}
        </h2>
        <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
      </div>

      {camActive ? (
        <div className="space-y-3">
          <div className="overflow-hidden rounded-2xl bg-slate-950 aspect-video">
            <video ref={videoRef} className="h-full w-full object-cover" playsInline muted />
          </div>
          <Button variant="outline" block onClick={stopCamera}>
            {t("ปิดกล้อง", "Stop camera")}
          </Button>
        </div>
      ) : (
        <Button variant="secondary" block onClick={startCamera}>
          <Camera className="h-4 w-4" />
          {t("เปิดกล้องสแกน QR", "Open camera scanner")}
        </Button>
      )}

      <div className="border-t border-slate-100 pt-4 space-y-2.5">
        <label className="block text-xs font-semibold text-slate-600">
          {t("หรือกรอกรหัสตั๋วผู้โดยสาร", "Or enter ticket code")}
        </label>
        <div className="flex gap-2">
          <Input value={code} onChange={(e) => setCode(e.target.value)} placeholder="SEXXXXXX" className="font-mono uppercase" />
          <Button variant="accent" loading={busy} onClick={() => verify(code)}>
            {t("ยืนยัน", "Verify")}
          </Button>
        </div>
      </div>

      {result && (
        <div
          className={`rounded-xl border p-3.5 text-sm font-medium ${
            result.ok ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          {result.msg}
        </div>
      )}
    </Card>
  );
}
