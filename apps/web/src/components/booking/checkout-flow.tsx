"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import QRCode from "qrcode";
import { Check, CreditCard, Lock, Plane, QrCode, ShieldCheck, Shirt, ShoppingBag, Tag, Trash2 } from "lucide-react";
import {
  DISCOUNT_CODES,
  EXPERIENCES,
  FLIGHTS,
  OPERATORS,
  RENTALS,
  RETURN_FLIGHTS,
  STAYS,
  TRY_ON,
  findExperience,
  findStay,
} from "@seatoo/domain/catalog";
import { addDays, applyDiscount, isValidCardNumber, nightsBetween, priceCart } from "@seatoo/domain/engine";
import { fmtDate, thb } from "@seatoo/domain/format";
import { PassengerManifestEntry, Trip, User } from "@seatoo/domain/types";
import { useCart, useT, useToast } from "@/components/shared/providers";
import { Badge, Button, Card, Counter, EmptyState, Field, Input, Modal, Segmented, Stepper, Switch } from "@/components/shared/ui";

export function CheckoutFlow({ initialUser }: { initialUser: User | null }) {
  const router = useRouter();
  const { lang, t, l } = useT();
  const { cart, ready, setCart, resetCart, itemCount } = useCart();
  const toast = useToast();

  const [step, setStep] = useState(0);
  const [name, setName] = useState(initialUser?.name ?? "");
  const [phone, setPhone] = useState(initialUser?.phone ?? "");
  const [email, setEmail] = useState(initialUser?.email ?? "");
  const [promoInput, setPromoInput] = useState("");
  const [appliedCode, setAppliedCode] = useState<string | undefined>();
  const [promoErr, setPromoErr] = useState<string | null>(null);
  const [payMethod, setPayMethod] = useState<"promptpay" | "card">("promptpay");
  const [pdpaAccepted, setPdpaAccepted] = useState(false);

  // Sync Passenger Manifest rows to pax count
  const passengers: PassengerManifestEntry[] = useMemo(() => {
    const pax = Math.max(1, cart.search.pax);
    const existing = cart.passengers ?? [];
    return Array.from({ length: pax }, (_, i) => {
      const cur = existing[i];
      if (cur) return cur;
      return {
        fullName: i === 0 ? name : "",
        idNumber: "",
        nationality: "TH" as const,
      };
    });
  }, [cart.passengers, cart.search.pax, name]);

  function updatePassenger(index: number, patch: Partial<PassengerManifestEntry>) {
    const next = passengers.map((p, i) => (i === index ? { ...p, ...patch } : p));
    setCart((c) => ({ ...c, passengers: next }));
  }

  // Card fields
  const [cardNumber, setCardNumber] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardCvv, setCardCvv] = useState("");
  const [cardErr, setCardErr] = useState<string | null>(null);

  // Payment modal state
  const [creating, setCreating] = useState(false);
  const [pendingTrip, setPendingTrip] = useState<Trip | null>(null);
  const [qrUrl, setQrUrl] = useState("");
  const [countdown, setCountdown] = useState(600);
  const [confirmingPay, setConfirmingPay] = useState(false);

  const days = nightsBetween(cart.search.date, cart.search.returnDate);
  const basePricing = useMemo(() => priceCart(cart), [cart]);
  const pricing = useMemo(() => applyDiscount(basePricing, appliedCode), [basePricing, appliedCode]);

  // Split credit preview
  const splitCredit = useMemo(() => {
    return cart.experiences.reduce((sum, ce) => {
      if (!ce.split) return sum;
      const exp = findExperience(ce.slug);
      if (!exp || !exp.splittable) return sum;
      const perPerson = Math.ceil(exp.price / Math.max(2, ce.splitSlots));
      return sum + (exp.price - perPerson);
    }, 0);
  }, [cart.experiences]);

  const payableNow = Math.max(0, pricing.total - splitCredit);

  useEffect(() => {
    if (!pendingTrip || payMethod !== "promptpay") return;
    let active = true;
    setCountdown(600);
    const id = setInterval(() => setCountdown((c) => Math.max(0, c - 1)), 1000);

    // Attempt live Omise PromptPay charge first; gracefully fall back to built-in QR when unconfigured
    fetch("/api/payments/promptpay", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tripCode: pendingTrip.code, amountThb: pendingTrip.pricing.total }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!active) return;
        if (data?.qrImageUrl) {
          setQrUrl(data.qrImageUrl);
          return;
        }
        return QRCode.toDataURL(`PROMPTPAY|SEATOO|${pendingTrip.code}|${pendingTrip.pricing.total}`, {
          width: 260,
          margin: 2,
          color: { dark: "#0b3b5b", light: "#ffffff" },
        }).then((url) => active && setQrUrl(url));
      })
      .catch(() => {
        if (!active) return;
        QRCode.toDataURL(`PROMPTPAY|SEATOO|${pendingTrip.code}|${pendingTrip.pricing.total}`, {
          width: 260,
          margin: 2,
          color: { dark: "#0b3b5b", light: "#ffffff" },
        }).then((url) => active && setQrUrl(url));
      });

    return () => {
      active = false;
      clearInterval(id);
    };
  }, [pendingTrip, payMethod]);

  function applyPromo() {
    const code = promoInput.trim().toUpperCase();
    if (!code) return;
    if (!DISCOUNT_CODES[code]) {
      setPromoErr(t("ไม่พบโค้ดส่วนลดนี้ (ลอง SEATOO10 หรือ WELCOME200)", "Invalid code (try SEATOO10 or WELCOME200)"));
      return;
    }
    setPromoErr(null);
    setAppliedCode(code);
    toast("success", t(`ใช้โค้ด ${code} สำเร็จ`, `Code ${code} applied`));
  }

  function setRentalQty(id: string, qty: number) {
    setCart((c) => {
      const rest = c.rentals.filter((r) => r.id !== id);
      return { ...c, rentals: qty > 0 ? [...rest, { id, qty, days }] : rest };
    });
  }

  function toggleTryOn(id: string) {
    setCart((c) => ({
      ...c,
      tryOn: c.tryOn.includes(id) ? c.tryOn.filter((x) => x !== id) : [...c.tryOn, id],
    }));
  }

  async function startPayment() {
    if (!name.trim() || phone.replace(/\D/g, "").length < 9) {
      toast("error", t("กรุณากรอกชื่อและเบอร์โทรให้ครบถ้วน", "Please enter your name and phone number"));
      setStep(0);
      return;
    }
    if (!pdpaAccepted) {
      toast(
        "error",
        t("กรุณายอมรับเงื่อนไขการให้บริการและนโยบาย PDPA ก่อนชำระเงิน", "Please accept the Terms of Service and PDPA policy before paying"),
      );
      return;
    }
    if (payMethod === "card") {
      if (!isValidCardNumber(cardNumber) || cardExpiry.length < 4 || cardCvv.length < 3) {
        setCardErr(t("กรุณาตรวจสอบหมายเลขบัตร วันหมดอายุ และ CVV", "Please check card number, expiry and CVV"));
        return;
      }
      setCardErr(null);
    }

    const finalPassengers = passengers.map((p, idx) => ({
      fullName: p.fullName.trim() || (idx === 0 ? name.trim() : `${name.trim()} (${idx + 1})`),
      idNumber: p.idNumber.trim(),
      nationality: p.nationality,
    }));

    setCreating(true);
    try {
      const res = await fetch("/api/trips", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cart: { ...cart, passengers: finalPassengers },
          contact: { name, phone, email },
          passengers: finalPassengers,
          pdpaAccepted: true,
          discountCode: appliedCode,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast("error", t("ไม่สามารถสร้างรายการจองได้", "Could not create booking"));
        return;
      }
      setPendingTrip(data.trip);
    } finally {
      setCreating(false);
    }
  }

  async function finishPayment() {
    if (!pendingTrip) return;
    setConfirmingPay(true);
    try {
      const res = await fetch(`/api/trips/${pendingTrip.code}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "pay", method: payMethod }),
      });
      if (!res.ok) {
        toast("error", t("การชำระเงินไม่สำเร็จ", "Payment failed"));
        return;
      }
      resetCart();
      toast("success", t("ชำระเงินสำเร็จ! ออก E-Ticket เรียบร้อย", "Payment confirmed! Your E-Ticket is ready"));
      router.push(`/trips/${pendingTrip.code}`);
      router.refresh();
    } finally {
      setConfirmingPay(false);
    }
  }

  if (!ready) return <div className="h-64 animate-pulse rounded-2xl bg-slate-100" />;

  if (itemCount === 0 && !pendingTrip) {
    return (
      <EmptyState
        icon={<ShoppingBag className="h-6 w-6" />}
        title={t("ยังไม่มีรายการในทริปของคุณ", "Your trip bag is empty")}
        body={t(
          "เริ่มต้นด้วยการค้นหารอบรถ-เรือ หรือเลือกทริปดำน้ำและที่พักบนเกาะหลีเป๊ะ",
          "Start by searching for airport-to-beach transfers or exploring Koh Lipe experiences.",
        )}
        action={
          <div className="flex flex-wrap justify-center gap-2">
            <Button href="/search" variant="accent">
              {t("ค้นหารถ & เรือ", "Search transfers")}
            </Button>
            <Button href="/destinations/koh-lipe" variant="outline">
              {t("สำรวจเกาะหลีเป๊ะ", "Explore Koh Lipe")}
            </Button>
          </div>
        }
      />
    );
  }

  const stay = cart.stay ? findStay(cart.stay.slug) : undefined;
  const op = cart.transfer ? OPERATORS.find((o) => o.id === cart.transfer?.operatorId) : undefined;
  const mins = String(Math.floor(countdown / 60)).padStart(2, "0");
  const secs = String(countdown % 60).padStart(2, "0");

  return (
    <>
      <div className="mb-8">
        <Stepper current={step} steps={[t("ผู้เดินทาง", "Traveler"), t("บริการเสริม", "Add-ons"), t("ชำระเงิน", "Payment")]} />
      </div>

      <div className="grid gap-8 lg:grid-cols-12 items-start">
        {/* Left main flow */}
        <div className="lg:col-span-7 space-y-6">
          {step === 0 && (
            <Card className="p-5 sm:p-6 space-y-5">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">{t("ข้อมูลผู้เดินทางหลัก", "Lead traveler details")}</h2>
                <p className="mt-0.5 text-sm text-slate-500">
                  {t("ใช้สำหรับออก E-Ticket และแจ้งเตือนสถานะรถ-เรือ", "Used for your E-Ticket and live transfer updates.")}
                </p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label={t("ชื่อ-นามสกุล *", "Full name *")}>
                  <Input value={name} onChange={(e) => setName(e.target.value)} placeholder={t("เช่น ณัฐพล ทะเลงาม", "e.g. Alex Chen")} />
                </Field>
                <Field label={t("เบอร์โทรศัพท์ *", "Mobile number *")}>
                  <Input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="081-234-5678" />
                </Field>
              </div>
              <Field label={t("อีเมล (สำหรับส่งใบเสร็จ)", "Email (for receipt)")}>
                <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
              </Field>

              {/* Marine Dept Passenger Manifest & National Park Fee */}
              <div className="rounded-xl border border-[#e7e2d8] bg-[#f8f6f1] p-4 space-y-3">
                <div>
                  <p className="text-xs font-bold text-neutral-900">
                    {t("รายชื่อผู้โดยสารสำหรับประกันภัยกรมเจ้าท่า & ค่าอุทยานฯ", "Marine Dept. Passenger Manifest & Park Fees")}
                  </p>
                  <p className="mt-0.5 text-[11px] text-neutral-500">
                    {t(
                      "อุทยานฯ ตะรุเตา: คนไทย ฿40 / ต่างชาติ ฿200 (+ ค่าเข้าท่าเรือ ฿20) เคลียร์ล่วงหน้า 100% ไม่มีบวกเพิ่ม",
                      "Tarutao National Park: Thai ฿40 / Foreigner ฿200 (+ ฿20 pier entry), 100% pass-through pre-cleared.",
                    )}
                  </p>
                </div>
                <div className="space-y-2.5">
                  {passengers.map((p, idx) => (
                    <div key={idx} className="grid gap-2 rounded-xl border border-[#e7e2d8] bg-white p-3 sm:grid-cols-12">
                      <div className="sm:col-span-5">
                        <label className="mb-1 block text-[11px] font-medium text-neutral-500">
                          {t(`ผู้โดยสารคนที่ ${idx + 1} (ชื่อ-นามสกุลจริง)`, `Passenger ${idx + 1} full name`)}
                        </label>
                        <Input
                          value={p.fullName}
                          onChange={(e) => updatePassenger(idx, { fullName: e.target.value })}
                          placeholder={idx === 0 ? name || t("ชื่อ-นามสกุล", "Full name") : t("ชื่อ-นามสกุล", "Full name")}
                          className="h-9 text-xs"
                        />
                      </div>
                      <div className="sm:col-span-4">
                        <label className="mb-1 block text-[11px] font-medium text-neutral-500">
                          {t("เลขบัตร ปชช. / Passport", "Thai ID / Passport No.")}
                        </label>
                        <Input
                          value={p.idNumber}
                          onChange={(e) => updatePassenger(idx, { idNumber: e.target.value })}
                          placeholder={p.nationality === "TH" ? "1-xxxx-xxxxx-xx-x" : "AA1234567"}
                          className="h-9 font-mono text-xs"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <label className="mb-1 block text-[11px] font-medium text-neutral-500">{t("สัญชาติ", "Nationality")}</label>
                        <select
                          value={p.nationality}
                          onChange={(e) => updatePassenger(idx, { nationality: e.target.value as "TH" | "INTL" })}
                          className="h-9 w-full rounded-xl border border-neutral-300 bg-white px-2 text-xs font-semibold text-neutral-900"
                        >
                          <option value="TH">{t("ไทย (฿40)", "Thai (฿40)")}</option>
                          <option value="INTL">{t("ต่างชาติ (฿200)", "Foreign (฿200)")}</option>
                        </select>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {cart.transfer && !cart.stay && (
                <div className="rounded-xl border border-[#e7e2d8] bg-[#f8f6f1] p-4 space-y-2">
                  <label className="block text-xs font-semibold text-neutral-800">
                    {t(
                      "พักที่รีสอร์ทไหนบนเกาะหลีเป๊ะ? (สำหรับจุดส่งเรือหางยาวหน้าหาด)",
                      "Which Koh Lipe resort are you staying at? (for beachfront longtail drop-off)",
                    )}
                  </label>
                  <select
                    value={cart.dropoffResort ?? "idyllic-concept"}
                    onChange={(e) => setCart((c) => ({ ...c, dropoffResort: e.target.value }))}
                    className="h-10 w-full rounded-xl border border-neutral-300 bg-white px-3 text-xs font-semibold text-neutral-900"
                  >
                    {STAYS.map((s) => (
                      <option key={s.slug} value={s.slug}>
                        {s.name} ({l(s.beach)})
                      </option>
                    ))}
                    <option value="Pattaya Beach">{t("รีสอร์ทอื่น — ลงหาดพัทยา", "Other resort — Pattaya Beach")}</option>
                    <option value="Sunrise Beach">{t("รีสอร์ทอื่น — ลงหาดซันไรส์", "Other resort — Sunrise Beach")}</option>
                    <option value="Sunset Beach">{t("รีสอร์ทอื่น — ลงหาดซันเซ็ต", "Other resort — Sunset Beach")}</option>
                  </select>
                </div>
              )}

              {cart.search.from === "hdy" && cart.transfer && (
                <div className="grid gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 text-xs font-semibold text-slate-800">
                      <Plane className="h-3.5 w-3.5 text-brand-700" />
                      {t("เที่ยวบินขาไป (ลง HDY)", "Arrival flight (into HDY)")}
                    </div>
                    <select
                      value={cart.search.flightCode ?? "FD3102"}
                      onChange={(e) => {
                        const fl = FLIGHTS.find((f) => f.code === e.target.value);
                        setCart((c) => ({
                          ...c,
                          search: { ...c.search, flightCode: fl?.code, flightTime: fl?.arrive },
                        }));
                      }}
                      className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold"
                    >
                      {FLIGHTS.map((f) => (
                        <option key={f.code} value={f.code}>
                          {f.code} ({f.airline}) · {t("ถึง", "arr")} {f.arrive}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 text-xs font-semibold text-slate-800">
                      <Plane className="h-3.5 w-3.5 rotate-45 text-emerald-600" />
                      {t("เที่ยวบินขากลับ (ออกจาก HDY)", "Return flight (from HDY)")}
                    </div>
                    <select
                      value={cart.search.returnFlightCode ?? "DD507"}
                      onChange={(e) => {
                        const rf = RETURN_FLIGHTS.find((f) => f.code === e.target.value);
                        setCart((c) => ({
                          ...c,
                          search: { ...c.search, returnFlightCode: rf?.code, returnFlightTime: rf?.departHdy },
                        }));
                      }}
                      className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold"
                    >
                      {RETURN_FLIGHTS.map((f) => (
                        <option key={f.code} value={f.code}>
                          {f.code} ({f.departHdy}) → {t("แนะนำเรือ", "Boat")} {f.recommendedBoat}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              <div className="flex justify-end pt-2">
                <Button
                  size="lg"
                  onClick={() => {
                    if (!name.trim() || phone.replace(/\D/g, "").length < 9) {
                      toast("error", t("กรุณากรอกชื่อและเบอร์โทร", "Please enter your name and phone"));
                      return;
                    }
                    setStep(1);
                  }}
                >
                  {t("ถัดไป: เลือกบริการเสริม", "Next: Add-ons")}
                </Button>
              </div>
            </Card>
          )}

          {step === 1 && (
            <div className="space-y-5">
              {/* Seamless 1-Click Quick-Bundle Strip */}
              {(!cart.transfer || !cart.stay || cart.experiences.length === 0) && (
                <Card className="border-[#e7e2d8] bg-[#f8f6f1] p-5 space-y-3">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-brand-700">
                      {t("ครบจบในบิลเดียว", "COMPLETE YOUR ISLAND TRIP")}
                    </p>
                    <h2 className="mt-0.5 text-base font-semibold text-neutral-900">
                      {t("เพิ่มรถ-เรือ, ที่พักหน้าหาด หรือ ทริปเรือส่วนตัวใน 1 คลิก", "Add transfers, beachfront stay or private boat in one click")}
                    </h2>
                  </div>
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {!cart.transfer && (
                      <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-white p-3 sm:col-span-2">
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-neutral-900">
                            {t(
                              "Hong Move 100% EV + สปีดโบ๊ท + หางยาวหน้าหาด (ไป-กลับ)",
                              "Hong Move 100% EV + Speedboat + Beach Longtail (Round trip)",
                            )}
                          </p>
                          <p className="text-[11px] text-neutral-500">
                            {t(
                              "รับสนามบินหาดใหญ่ (HDY) ซิงค์เวลาเรือ 11:30 น. + 1-QR Fast-Track",
                              "HDY Airport pickup synced to 11:30 boat + 1-QR pier fast-track",
                            )}
                          </p>
                        </div>
                        <Button
                          size="sm"
                          variant="primary"
                          onClick={() => {
                            setCart((c) => ({
                              ...c,
                              transfer: { slotTime: "11:30", operatorId: "satun-sea-line", vanType: "hongmove-ev" },
                            }));
                            toast("success", t("เพิ่มรถ Hong Move EV + สปีดโบ๊ทลงทริปแล้ว", "Added Hong Move EV + Speedboat transfer"));
                          }}
                        >
                          + {t("เพิ่ม", "Add")}
                        </Button>
                      </div>
                    )}
                    {!cart.stay &&
                      STAYS.slice(0, 2).map((s) => (
                        <div
                          key={s.slug}
                          className="flex items-center justify-between gap-2 rounded-xl border border-[#e7e2d8] bg-white p-3"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold text-neutral-900">{s.name}</p>
                            <p className="text-[11px] text-neutral-500 tabular">
                              {thb(s.pricePerNight)}/{t("คืน", "night")}
                            </p>
                          </div>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setCart((c) => ({ ...c, stay: { slug: s.slug } }));
                              toast("success", t(`เพิ่ม ${s.name} ลงทริปแล้ว`, `Added ${s.name}`));
                            }}
                          >
                            + {t("เพิ่ม", "Add")}
                          </Button>
                        </div>
                      ))}
                    {cart.experiences.length === 0 &&
                      EXPERIENCES.slice(0, 2).map((ex) => (
                        <div
                          key={ex.slug}
                          className="flex items-center justify-between gap-2 rounded-xl border border-[#e7e2d8] bg-white p-3"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold text-neutral-900">{l(ex.title)}</p>
                            <p className="text-[11px] text-neutral-500 tabular">
                              {thb(ex.price)}/{ex.priceUnit === "boat" ? t("ลำ", "boat") : t("ท่าน", "pax")}
                            </p>
                          </div>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setCart((c) => ({
                                ...c,
                                experiences: [
                                  ...c.experiences,
                                  { slug: ex.slug, date: addDays(c.search.date, 1), time: ex.slots[0], split: false, splitSlots: 4 },
                                ],
                              }));
                              toast("success", t("เพิ่มทริปเรือลงบิลแล้ว", "Added experience"));
                            }}
                          >
                            + {t("เพิ่ม", "Add")}
                          </Button>
                        </div>
                      ))}
                  </div>
                </Card>
              )}

              {/* Delay protection */}
              {cart.transfer && (
                <Card className="p-5 flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        {t("ประกันเลื่อนรอบเรือเมื่อเที่ยวบินล่าช้า", "Flight Delay Protection")} · <span className="tabular">{thb(300)}</span>
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {t(
                          "ไฟล์ทดีเลย์เลื่อนรอบรถและเรือให้ฟรีทันที ไม่มีค่าธรรมเนียมเพิ่ม",
                          "Free instant rebooking onto the next van & boat if your flight is delayed.",
                        )}
                      </p>
                    </div>
                  </div>
                  <Switch
                    checked={cart.delayProtection}
                    onChange={(v) => setCart((c) => ({ ...c, delayProtection: v }))}
                    label="Delay protection"
                  />
                </Card>
              )}

              {/* Sanitised gear rentals */}
              <Card className="p-5 space-y-4">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">{t("เช่าอุปกรณ์ดำน้ำส่งพร้อมเรือ", "Add sanitised gear rental")}</h2>
                  <p className="text-xs text-slate-500">
                    {t(`คำนวณสำหรับ ${days} วัน ซีลถุงฆ่าเชื้อทุกชิ้น`, `Priced for ${days} days, cleaned and sealed`)}
                  </p>
                </div>
                <div className="divide-y divide-slate-100">
                  {RENTALS.map((r) => {
                    const qty = cart.rentals.find((x) => x.id === r.id)?.qty ?? 0;
                    return (
                      <div key={r.id} className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
                        <div>
                          <p className="text-sm font-medium text-slate-900">{l(r.name)}</p>
                          <p className="text-xs text-slate-500 tabular">
                            {thb(r.pricePerDay)}/{t("วัน", "day")}
                          </p>
                        </div>
                        <Counter value={qty} onChange={(q) => setRentalQty(r.id, q)} min={0} max={10} />
                      </div>
                    );
                  })}
                </div>
              </Card>

              {/* Try-on items */}
              <Card className="p-5 space-y-3">
                <div className="flex items-center gap-2">
                  <Shirt className="h-4 w-4 text-brand-700" />
                  <h2 className="text-base font-semibold text-slate-900">
                    {t("ลองสินค้าแบรนด์พาร์ทเนอร์ที่รีสอร์ท", "Try-before-you-buy at your resort")}
                  </h2>
                  <Badge tone="success">{t("ฟรี ฿0", "Free")}</Badge>
                </div>
                <p className="text-xs text-slate-500">
                  {t(
                    "วางรอให้ลองที่รีสอร์ท ถูกใจค่อยกดสั่งซื้อส่งตรงกลับบ้าน",
                    "Delivered to your resort to try on; order online for home delivery only if you love it.",
                  )}
                </p>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {TRY_ON.map((item) => {
                    const on = cart.tryOn.includes(item.id);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => toggleTryOn(item.id)}
                        className={`rounded-xl border p-3.5 text-left transition ${
                          on ? "border-brand-700 bg-brand-50/60" : "border-slate-200 hover:border-slate-300"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-brand-700">{item.brand}</span>
                          {on && <Check className="h-4 w-4 text-brand-700" />}
                        </div>
                        <p className="mt-0.5 text-sm font-semibold text-slate-900">{l(item.name)}</p>
                        <p className="mt-1 text-xs text-slate-500 tabular">
                          {t("ราคาหากสั่งซื้อ", "Retail")}: {thb(item.price)}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </Card>

              <div className="flex justify-between pt-2">
                <Button variant="outline" onClick={() => setStep(0)}>
                  {t("ย้อนกลับ", "Back")}
                </Button>
                <Button size="lg" onClick={() => setStep(2)}>
                  {t("ถัดไป: ชำระเงิน", "Next: Payment")}
                </Button>
              </div>
            </div>
          )}

          {step === 2 && (
            <Card className="p-5 sm:p-6 space-y-5">
              <h2 className="text-lg font-semibold text-slate-900">{t("วิธีชำระเงิน", "Payment method")}</h2>

              <Segmented
                value={payMethod}
                onChange={setPayMethod}
                className="w-full"
                options={[
                  {
                    value: "promptpay",
                    label: (
                      <span className="inline-flex items-center gap-1.5">
                        <QrCode className="h-4 w-4" /> PromptPay QR
                      </span>
                    ),
                  },
                  {
                    value: "card",
                    label: (
                      <span className="inline-flex items-center gap-1.5">
                        <CreditCard className="h-4 w-4" /> {t("บัตรเครดิต / เดบิต", "Credit / Debit card")}
                      </span>
                    ),
                  },
                ]}
              />

              {payMethod === "promptpay" ? (
                <div className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
                  {t(
                    "ระบบจะแสดง QR พร้อมเพย์สำหรับยอดสุทธิทันทีที่กดยืนยัน ไม่มีค่าธรรมเนียมเพิ่มเติม",
                    "A PromptPay QR code for the exact amount will appear on the next screen with zero fees.",
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  <Field label={t("หมายเลขบัตร", "Card number")} error={cardErr ?? undefined}>
                    <Input
                      value={cardNumber}
                      onChange={(e) => setCardNumber(e.target.value)}
                      placeholder="4242 4242 4242 4242"
                      inputMode="numeric"
                    />
                  </Field>
                  <div className="grid grid-cols-2 gap-3">
                    <Field label={t("วันหมดอายุ (MM/YY)", "Expiry (MM/YY)")}>
                      <Input value={cardExpiry} onChange={(e) => setCardExpiry(e.target.value)} placeholder="12/28" maxLength={5} />
                    </Field>
                    <Field label="CVV">
                      <Input
                        value={cardCvv}
                        onChange={(e) => setCardCvv(e.target.value)}
                        placeholder="123"
                        maxLength={4}
                        inputMode="numeric"
                      />
                    </Field>
                  </div>
                </div>
              )}

              {/* Promo code */}
              <div className="border-t border-slate-100 pt-4 space-y-2">
                <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                  <Tag className="h-3.5 w-3.5" /> {t("โค้ดส่วนลด", "Promo code")}
                </label>
                <div className="flex gap-2">
                  <Input value={promoInput} onChange={(e) => setPromoInput(e.target.value)} placeholder="SEATOO10" className="uppercase" />
                  <Button type="button" variant="outline" onClick={applyPromo}>
                    {t("ใช้โค้ด", "Apply")}
                  </Button>
                </div>
                {promoErr && <p className="text-xs text-red-600">{promoErr}</p>}
                {appliedCode && (
                  <p className="text-xs font-medium text-emerald-700">
                    ✓ {appliedCode}: {l(DISCOUNT_CODES[appliedCode].label)}
                  </p>
                )}
              </div>

              {/* Zero-Error Pre-Flight & Accommodation Guardrail */}
              <div className="rounded-xl border border-[#e7e2d8] bg-[#f8f6f1] p-4 space-y-2 text-xs">
                <p className="font-bold text-neutral-900">
                  {t("เช็กลิสต์ป้องกันพลาดก่อนออกตั๋ว (Zero-Error Check)", "Pre-booking verification check")}
                </p>
                <div className="space-y-1.5 text-neutral-700">
                  <div className="flex items-center justify-between gap-2">
                    <span>
                      {cart.transfer
                        ? `✓ ${t("ซิงค์รถ-เรือขาไป-กลับครบแล้ว", "Outbound & return transfer synced")} (${cart.transfer.slotTime})`
                        : `⚠ ${t("ยังไม่มีรถ-เรือรับส่งในบิลนี้", "No airport/boat transfer in this trip")}`}
                    </span>
                    {!cart.transfer && (
                      <button type="button" onClick={() => setStep(1)} className="font-semibold text-brand-700 underline">
                        {t("เพิ่มใน 1 คลิก", "Add")}
                      </button>
                    )}
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span>
                      {cart.stay
                        ? `✓ ${t("รวมที่พักหน้าหาดแล้ว", "Beachfront stay included")} (${stay?.name})`
                        : cart.dropoffResort
                          ? `✓ ${t("ระบุรีสอร์ทปลายทางแล้ว", "Drop-off resort set")} (${findStay(cart.dropoffResort)?.name ?? cart.dropoffResort})`
                          : `⚠ ${t("ยังไม่ระบุที่พักบนเกาะหลีเป๊ะ — ระวังไม่มีที่พักหรือจุดลงเรือไม่ตรง", "No Koh Lipe resort selected yet")}`}
                    </span>
                    {!cart.stay && !cart.dropoffResort && (
                      <button type="button" onClick={() => setStep(0)} className="font-semibold text-brand-700 underline">
                        {t("ระบุที่พัก", "Set resort")}
                      </button>
                    )}
                  </div>
                  {cart.transfer && (
                    <div className="flex items-center justify-between gap-2">
                      <span>
                        {cart.delayProtection
                          ? `✓ ${t("เปิดคุ้มครองไฟล์ทดีเลย์แล้ว (เลื่อนรอบเรือฟรี)", "Flight Delay Protection active")}`
                          : `⚠ ${t("ยังไม่เปิดประกันไฟล์ทดีเลย์ (+฿300)", "Flight Delay Protection off (+฿300)")}`}
                      </span>
                      {!cart.delayProtection && (
                        <button
                          type="button"
                          onClick={() => setCart((c) => ({ ...c, delayProtection: true }))}
                          className="font-semibold text-brand-700 underline"
                        >
                          {t("เปิดคุ้มครอง", "Enable")}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Seamless Arrival Guarantee & Cancellation */}
              <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/60 p-4 text-xs text-emerald-950 space-y-1">
                <p className="flex items-center gap-1.5 font-semibold">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
                  {t("Seamless Arrival Guarantee", "Seamless Arrival Guarantee")}
                </p>
                <p className="text-emerald-900/80 leading-relaxed">
                  {t(
                    "ยกเลิกฟรีล่วงหน้า 48 ชม. · เที่ยวบินที่อยู่ในเงื่อนไขล่าช้าจนตกเรือ: เลื่อนรอบรถ–เรือ หรือเรือเช้าวันถัดไป + ที่พักใกล้ท่าเรือ 1 คืนฟรี · กรณีประกาศงดเดินเรือ: เลื่อนรอบให้ฟรี แต่ผู้เดินทางชำระค่าที่พักเอง",
                    "Free cancellation up to 48 hrs before departure · Eligible flight delayed and you miss the boat: free rebooking, or next-morning boat + 1 night near the pier on us · Sailings suspended by authorities: free rebooking, accommodation at your own cost.",
                  )}
                </p>
              </div>

              {/* PDPA & Terms Consent */}
              <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={pdpaAccepted}
                  onChange={(e) => setPdpaAccepted(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-brand-700 focus:ring-brand-600"
                />
                <span className="leading-relaxed">
                  {t("ฉันยอมรับ ", "I agree to the ")}
                  <Link href="/terms" target="_blank" className="font-semibold text-brand-700 underline">
                    {t("เงื่อนไขการให้บริการและนโยบายการคืนเงิน", "Terms & Cancellation Policy")}
                  </Link>
                  {t(" และ ", " and ")}
                  <Link href="/privacy" target="_blank" className="font-semibold text-brand-700 underline">
                    {t("นโยบายคุ้มครองข้อมูลส่วนบุคคล (PDPA)", "PDPA Privacy Policy")}
                  </Link>
                  {t(
                    " รวมถึงยินยอมให้ส่งข้อมูลรายชื่อผู้โดยสารแก่กรมเจ้าท่าและผู้ให้บริการรถ-เรือเพื่อการเดินทางและประกันภัย",
                    " including sharing passenger manifest details with the Marine Department and transfer operators for boarding insurance.",
                  )}
                </span>
              </label>

              <div className="flex items-center justify-between gap-3 pt-2">
                <Button variant="outline" onClick={() => setStep(1)}>
                  {t("ย้อนกลับ", "Back")}
                </Button>
                <Button variant="accent" size="lg" loading={creating} onClick={startPayment} className="flex-1 sm:flex-initial">
                  <Lock className="h-4 w-4" />
                  {t(`ชำระเงิน ${thb(payableNow)}`, `Pay ${thb(payableNow)}`)}
                </Button>
              </div>
            </Card>
          )}
        </div>

        {/* Right sticky itinerary summary */}
        <div className="lg:col-span-5 lg:sticky lg:top-24">
          <Card className="p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-semibold text-slate-900">{t("สรุปทริปของคุณ", "Trip summary")}</h3>
                <p className="text-xs text-slate-500">
                  {fmtDate(cart.search.date, lang)} – {fmtDate(cart.search.returnDate, lang)} · {cart.search.pax} {t("ท่าน", "pax")}
                </p>
              </div>
              <Link href="/search" className="text-xs font-semibold text-brand-700 hover:underline">
                {t("แก้ไข", "Edit")}
              </Link>
            </div>

            {/* Editable items */}
            <div className="space-y-3 text-sm">
              {cart.transfer && (
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-medium text-slate-900">
                      {op?.name} · {cart.transfer.slotTime}
                    </p>
                    <p className="text-xs text-slate-500">
                      {cart.transfer.vanType === "hongmove-mpv"
                        ? "Hong Move EV MPV"
                        : cart.transfer.vanType === "hongmove-ev" || cart.transfer.vanType === "private"
                          ? "Hong Move 100% EV"
                          : t("Hong Move × Shared VIP", "Hong Move × Shared VIP")}{" "}
                      + {t("สปีดโบ๊ท + หางยาวหน้าหาด", "Speedboat + longtail")}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCart((c) => ({ ...c, transfer: undefined }))}
                    className="text-slate-400 hover:text-red-600"
                    aria-label="remove transfer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              )}

              {stay && (
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-medium text-slate-900">{stay.name}</p>
                    <p className="text-xs text-slate-500">
                      {l(stay.beach)} · {days} {t("คืน", "nights")}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCart((c) => ({ ...c, stay: undefined }))}
                    className="text-slate-400 hover:text-red-600"
                    aria-label="remove stay"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              )}

              {cart.experiences.map((ce) => {
                const exp = findExperience(ce.slug);
                if (!exp) return null;
                return (
                  <div key={ce.slug} className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-medium text-slate-900">{l(exp.title)}</p>
                      <p className="text-xs text-slate-500">
                        {fmtDate(ce.date, lang)} · {ce.time}
                        {ce.split ? ` · ${t(`หาร ${ce.splitSlots} คน`, `Split ${ce.splitSlots} ways`)}` : ""}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setCart((c) => ({ ...c, experiences: c.experiences.filter((x) => x.slug !== ce.slug) }))}
                      className="text-slate-400 hover:text-red-600"
                      aria-label="remove experience"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Price lines */}
            <div className="space-y-2 border-t border-slate-100 pt-3 text-sm">
              {pricing.lines.map((line) => (
                <div key={line.key} className="flex justify-between gap-2 text-slate-600">
                  <span className="truncate">{l(line.label)}</span>
                  <span className="shrink-0 font-medium text-slate-900 tabular">{thb(line.amount)}</span>
                </div>
              ))}
              {splitCredit > 0 && (
                <div className="flex justify-between text-brand-700">
                  <span>{t("ส่วนที่เพื่อนจ่ายผ่านลิงก์หาร", "Friends' split share")}</span>
                  <span className="font-medium tabular">{thb(-splitCredit)}</span>
                </div>
              )}
              {pricing.discount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>
                    {t("ส่วนลด", "Discount")} ({pricing.discountCode})
                  </span>
                  <span className="font-medium tabular">{thb(-pricing.discount)}</span>
                </div>
              )}
            </div>

            <div className="flex items-baseline justify-between border-t border-slate-200 pt-3">
              <span className="text-sm font-semibold text-slate-700">{t("ยอดชำระวันนี้", "Total due now")}</span>
              <span className="text-2xl font-bold text-slate-900 tabular">{thb(payableNow)}</span>
            </div>
          </Card>
        </div>
      </div>

      {/* Mobile Sticky Bottom CTA Bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-neutral-200 bg-white/95 px-4 py-3 shadow-pop backdrop-blur-md lg:hidden">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-4">
          <div>
            <p className="text-[11px] text-neutral-500">{t("ยอดชำระวันนี้", "Total due now")}</p>
            <p className="text-lg font-bold text-neutral-900 tabular">{thb(payableNow)}</p>
          </div>
          {step < 2 ? (
            <Button
              variant="primary"
              onClick={() => {
                if (step === 0 && (!name.trim() || phone.replace(/\D/g, "").length < 9)) {
                  toast("error", t("กรุณากรอกชื่อและเบอร์โทร", "Please enter your name and phone"));
                  return;
                }
                setStep((s) => Math.min(2, s + 1));
              }}
            >
              {step === 0 ? t("ถัดไป: บริการเสริม", "Next: Add-ons") : t("ถัดไป: ชำระเงิน", "Next: Payment")}
            </Button>
          ) : (
            <Button variant="accent" loading={creating} onClick={startPayment}>
              <Lock className="h-4 w-4" />
              {t("ชำระเงินเลย", "Pay now")}
            </Button>
          )}
        </div>
      </div>

      {/* Payment Modal */}
      <Modal
        open={Boolean(pendingTrip)}
        onClose={() => setPendingTrip(null)}
        title={
          payMethod === "promptpay" ? t("สแกนชำระด้วย PromptPay", "Pay with PromptPay") : t("ยืนยันการชำระด้วยบัตร", "Confirm card payment")
        }
        size="sm"
      >
        {pendingTrip && (
          <div className="space-y-5 pt-2 text-center">
            <div>
              <p className="text-xs text-slate-500">
                {t("รหัสการจอง", "Booking ref")} {pendingTrip.code}
              </p>
              <p className="mt-1 text-3xl font-bold text-slate-900 tabular">{thb(pendingTrip.pricing.total)}</p>
            </div>

            {payMethod === "promptpay" ? (
              <>
                <div className="mx-auto inline-block rounded-2xl border border-slate-200 bg-white p-3">
                  {qrUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={qrUrl} alt="PromptPay QR" className="h-52 w-52" />
                  ) : (
                    <div className="h-52 w-52 animate-pulse rounded-lg bg-slate-100" />
                  )}
                </div>
                <p className="text-xs text-slate-500 tabular">
                  {t("QR หมดอายุใน", "Expires in")}{" "}
                  <span className="font-semibold text-slate-900">
                    {mins}:{secs}
                  </span>
                </p>
              </>
            ) : (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-left text-sm space-y-1">
                <p className="font-semibold text-slate-900">3-D Secure Verification</p>
                <p className="text-xs text-slate-500">
                  {t("บัตรลงท้าย", "Card ending")} •••• {cardNumber.replace(/\D/g, "").slice(-4) || "4242"}
                </p>
              </div>
            )}

            <Button variant="accent" size="lg" block loading={confirmingPay} onClick={finishPayment}>
              {payMethod === "promptpay" ? t("ฉันชำระเงินเรียบร้อยแล้ว", "I have completed payment") : t("ยืนยันการชำระเงิน", "Authorize payment")}
            </Button>
          </div>
        )}
      </Modal>
    </>
  );
}
