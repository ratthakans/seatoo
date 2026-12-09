"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, Copy, Download, ExternalLink, QrCode, RefreshCw, ShieldCheck, Wallet } from "lucide-react";
import { loc, thb } from "@seatoo/domain/format";
import { listCatalog } from "@seatoo/domain/marketplace";
import { PILLAR_MARGIN_RATE, type PayoutLedgerSummary, type RequestSlaAlert } from "@seatoo/domain/settlement";
import { useT, useToast } from "@/components/shared/providers";
import { Button, Card } from "@/components/shared/ui";
import { SHOW_MARKETPLACE_TABS } from "@/components/backoffice/flags";
import { apiErrorText } from "@/components/backoffice/status";
import { callApi } from "./api";
import { LoadErrorCard } from "./load-error";
import { mergeRatings, ratingLabel, saleStatus, type VerifiedRating } from "./catalog-labels";

interface Wave2IslandInsight {
  routeId: string;
  islandTh: string;
  islandEn: string;
  provinceEn: string;
  wave: number;
  status: string;
  signups: number;
  launchTarget: number;
  readinessPct: number;
}

interface PayoutsApiResponse {
  ledger: PayoutLedgerSummary;
  slaAlerts: RequestSlaAlert[];
  wave2Insights: Wave2IslandInsight[];
}

/**
 * SEATOO v10.1 Phase 3 — Backoffice Marketplace Payouts Ledger, QR Redeem,
 * Request SLA 30-Min Escalations, Captain Magic Link Copy & Marine Dept CSV Export.
 */
export function MarketplacePayoutsPanel() {
  const { t, lang } = useT();
  const toast = useToast();
  const [data, setData] = useState<PayoutsApiResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [scanCode, setScanCode] = useState("");
  const [busyCode, setBusyCode] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const r = await callApi<PayoutsApiResponse>("/api/v1/ops/payouts");
    if (r.ok) {
      setData({ ledger: r.data.ledger, slaAlerts: r.data.slaAlerts ?? [], wave2Insights: r.data.wave2Insights ?? [] });
      setError(null);
    } else {
      // R-12: never keep showing ฿0 (or old totals) after a failed load.
      setData(null);
      setError(r.error);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  /** R-11: redeeming releases the T+1 payout and can't be undone — always ask first. */
  async function redeem(code: string) {
    const clean = code.trim().toUpperCase();
    if (!clean) return;
    if (
      !window.confirm(
        t(
          `ตัดสิทธิ์ voucher ${clean}? ใช้เมื่อแขกมาใช้บริการจริงแล้วเท่านั้น — ยอดจะถูกปลดให้โอนพาร์ทเนอร์ (T+1) และย้อนกลับไม่ได้`,
          `Redeem voucher ${clean}? Only when the guest has really used it — the partner payout (T+1) is released and this can't be undone.`,
        ),
      )
    )
      return;
    setBusyCode(clean);
    const r = await callApi<{ alreadyRedeemed?: boolean; guestName?: string }>(`/api/v1/ops/vouchers/${encodeURIComponent(clean)}/redeem`, {
      method: "POST",
    });
    setBusyCode(null);
    if (!r.ok) {
      toast("error", apiErrorText(r.error, lang), clean);
      return;
    }
    toast(
      "success",
      r.data.alreadyRedeemed
        ? t("บัตรนี้ถูกใช้ไปแล้วก่อนหน้านี้", "Voucher was already redeemed")
        : t("ตัดสิทธิ์แล้ว · ปลดยอดโอน T+1", "Voucher redeemed · T+1 payout released"),
      r.data.guestName ? `${clean} · ${r.data.guestName}` : clean,
    );
    setScanCode("");
    await load();
  }

  function copyMagicLink(token: string) {
    const url = `${window.location.origin}/operator/run/${token}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    toast("success", t("คัดลอกลิงก์ LINE Magic Link แล้ว", "Captain Magic Link copied"), url);
  }

  const totals = data?.ledger.totals ?? null;
  const rows = data?.ledger.rows ?? [];
  const alerts = data?.slaAlerts ?? [];
  const wave2 = data?.wave2Insights ?? [];

  return (
    <div className="space-y-6">
      {/* Header + Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-extrabold text-brand-900">
            {t("Marketplace Payouts Ledger & Escrow T+1", "Marketplace Payouts Ledger & Escrow T+1")}
          </h2>
          <p className="text-xs text-slate-500">
            {t(
              "แยกยอด Gross · Stripe Fee · Operator Net · WHT 3% · SEATOO Net Margin อัตโนมัติ และปลดล็อกโอนเงินเมื่อสแกน QR จริง",
              "Auto-calculates Gross · Stripe Fee · Operator Net · WHT 3% · SEATOO Net Margin and unlocks T+1 payout on QR redemption.",
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <a
            href="/api/v1/ops/payouts?format=csv"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-stone-hairline bg-white px-3.5 text-xs font-bold text-brand-900 shadow-xs transition hover:bg-linen"
          >
            <Download className="h-3.5 w-3.5" />
            {t("Export Manifest (กรมเจ้าท่า & ประกัน)", "Export Manifest CSV")}
          </a>
          <Button size="sm" variant="outline" onClick={load} loading={loading}>
            <RefreshCw className="h-3.5 w-3.5" />
            {t("รีเฟรช", "Refresh")}
          </Button>
        </div>
      </div>

      {error && <LoadErrorCard error={error} onRetry={() => void load()} what={t("โหลด Ledger ไม่สำเร็จ", "Could not load the ledger")} />}
      {!data && !error && <p className="text-sm text-slate-500">{t("กำลังโหลด…", "Loading…")}</p>}

      {data && (
        <>
          {/* Request SLA 30-Min Auto-Escalation Alerts */}
          {alerts.length > 0 && (
            <div className="space-y-2 rounded-2xl border border-red-300 bg-red-50/80 p-4">
              <div className="flex items-center gap-2 text-sm font-extrabold text-red-900">
                <AlertTriangle className="h-4 w-4 text-red-600" />
                {t(`แจ้งเตือน Request SLA (${alerts.length} รายการรอพาร์ทเนอร์ตอบรับ)`, `Partner SLA Escalations (${alerts.length})`)}
              </div>
              <div className="space-y-2">
                {alerts.map((a) => (
                  <div
                    key={a.voucherCode ?? a.orderCode}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white p-3 text-xs shadow-xs"
                  >
                    <div>
                      <span
                        className={`mr-2 rounded-full px-2 py-0.5 font-extrabold ${
                          a.level === "ops_escalated_30m" ? "bg-red-600 text-white" : "bg-amber-500 text-white"
                        }`}
                      >
                        {a.level === "ops_escalated_30m" ? `> 30m (${a.elapsedMinutes}m)` : `> 15m (${a.elapsedMinutes}m)`}
                      </span>
                      <strong className="font-mono text-brand-900">{a.voucherCode}</strong> · {lang === "th" ? a.titleTh : a.titleEn} ·{" "}
                      {a.guestName} ({a.date})
                    </div>
                    {a.magicToken && (
                      <button
                        type="button"
                        onClick={() => copyMagicLink(a.magicToken!)}
                        className="inline-flex items-center gap-1 rounded-lg bg-brand-900 px-2.5 py-1 font-bold text-white hover:bg-brand-800"
                      >
                        <Copy className="h-3 w-3" />
                        {t("คัดลอก Magic Link ส่งกัปตัน", "Copy Captain Magic Link")}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Financial Unit Economics KPI Grid */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
            <Card className="p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{t("ยอดขายรวม Gross", "Gross GMV")}</p>
              <p className="mt-1 text-xl font-extrabold text-brand-900 tabular">{thb(totals?.grossThb ?? 0)}</p>
              <p className="mt-0.5 text-[11px] text-slate-500">Stripe: -{thb(totals?.stripeFeeThb ?? 0)}</p>
            </Card>
            <Card className="p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                {t("พร้อมโอนพาร์ทเนอร์ (T+1)", "Ready for T+1 Payout")}
              </p>
              <p className="mt-1 text-xl font-extrabold text-emerald-700 tabular">{thb(totals?.readyForPayoutThb ?? 0)}</p>
              <p className="mt-0.5 text-[11px] text-emerald-700">
                {totals?.redeemedCount ?? 0} {t("ใบสแกนแล้ว ✓", "redeemed ✓")}
              </p>
            </Card>
            <Card className="p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{t("ล็อกใน Escrow", "Escrow Locked")}</p>
              <p className="mt-1 text-xl font-extrabold text-amber-700 tabular">{thb(totals?.escrowLockedThb ?? 0)}</p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                {totals?.pendingRedeemCount ?? 0} {t("ใบรอสแกน", "awaiting scan")}
              </p>
            </Card>
            <Card className="p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                {t("หัก ณ ที่จ่าย WHT 3%", "WHT 3% Withheld")}
              </p>
              <p className="mt-1 text-xl font-extrabold text-brand-900 tabular">{thb(totals?.wht3Thb ?? 0)}</p>
              <p className="mt-0.5 text-[11px] text-slate-500">{t("ภ.ง.ด. 3/53 อัตโนมัติ", "Thai tax auto-split")}</p>
            </Card>
            <Card className="border-brand-200 bg-brand-50/50 p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-brand-800">
                {t("กำไรสุทธิ SEATOO", "SEATOO Net Margin")}
              </p>
              <p className="mt-1 text-xl font-extrabold text-brand-900 tabular">{thb(totals?.seatooNetMarginThb ?? 0)}</p>
              <p className="mt-0.5 text-[11px] text-brand-700">{t("หลังหัก Stripe + พาร์ทเนอร์", "Post Stripe & Partner Net")}</p>
            </Card>
          </div>

          {/* Quick QR Voucher Scanner / Manual Redeem Bar */}
          <Card className="p-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                redeem(scanCode);
              }}
              className="flex flex-col gap-3 sm:flex-row sm:items-center"
            >
              <div className="flex items-center gap-2 text-sm font-extrabold text-brand-900">
                <QrCode className="h-5 w-5 text-brand-700" />
                <span>{t("ตัดสิทธิ์ QR Voucher (ปลดล็อก T+1):", "Redeem QR Voucher:")}</span>
              </div>
              <input
                type="text"
                value={scanCode}
                onChange={(e) => setScanCode(e.target.value)}
                placeholder="SO-XXXXXX-AC1"
                className="h-10 flex-1 rounded-xl border border-stone-hairline bg-linen px-3 font-mono text-sm font-bold uppercase outline-none focus:border-brand-700 focus:bg-white"
              />
              <Button type="submit" size="sm" loading={busyCode !== null && busyCode === scanCode.trim().toUpperCase()}>
                <CheckCircle2 className="h-4 w-4" />
                {t("ตัดสิทธิ์ REDEEM ✓", "Redeem Voucher")}
              </Button>
            </form>
          </Card>

          {/* Settlement Ledger Table */}
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-stone-hairline bg-linen text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Voucher</th>
                    <th className="px-4 py-3">{t("รายการ & แขก", "Service & Guest")}</th>
                    <th className="px-4 py-3 text-right">Gross</th>
                    <th className="px-4 py-3 text-right">Stripe</th>
                    <th className="px-4 py-3 text-right">WHT 3%</th>
                    <th className="px-4 py-3 text-right">{t("โอนพาร์ทเนอร์", "Partner Net")}</th>
                    <th className="px-4 py-3 text-right">SEATOO Net</th>
                    <th className="px-4 py-3">{t("สถานะ & Magic Link", "Escrow & Actions")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-hairline">
                  {rows.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-4 py-10 text-center text-sm text-slate-500">
                        <Wallet className="mx-auto mb-2 h-6 w-6 text-slate-300" />
                        {t(
                          "ยังไม่มีออเดอร์ Marketplace ที่ชำระเงินแล้ว — ลองสั่งซื้อผ่านหน้า /cart เพื่อดูยอดแยกอัตโนมัติ",
                          "No paid Marketplace orders yet — complete a checkout on /cart to see live settlement splits.",
                        )}
                      </td>
                    </tr>
                  ) : (
                    rows.map((r) => (
                      <tr key={r.voucherCode} className="hover:bg-linen/50">
                        <td className="px-4 py-3 align-top">
                          <span className="font-mono font-extrabold text-brand-900">{r.voucherCode}</span>
                          <p className="mt-0.5 text-[11px] text-slate-500">{r.date}</p>
                        </td>
                        <td className="px-4 py-3 align-top">
                          <p className="font-bold text-slate-900">{lang === "th" ? r.titleTh : r.titleEn}</p>
                          <p className="text-[11px] text-slate-500">
                            {r.guestName} · {r.pax} pax · {r.kind.toUpperCase()}
                          </p>
                        </td>
                        <td className="px-4 py-3 text-right align-top font-bold tabular">{thb(r.grossThb)}</td>
                        <td className="px-4 py-3 text-right align-top text-slate-500 tabular">-{thb(r.stripeFeeThb)}</td>
                        <td className="px-4 py-3 text-right align-top text-slate-500 tabular">-{thb(r.wht3Thb)}</td>
                        <td className="px-4 py-3 text-right align-top font-extrabold text-brand-900 tabular">
                          {thb(r.operatorNetPayoutThb)}
                        </td>
                        <td className="px-4 py-3 text-right align-top font-extrabold text-emerald-700 tabular">
                          {thb(r.seatooNetMarginThb)}
                        </td>
                        <td className="px-4 py-3 align-top">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                                r.escrowStatus === "ready_for_payout" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"
                              }`}
                            >
                              {r.escrowStatus === "ready_for_payout"
                                ? t("พร้อมโอน T+1 ✓", "T+1 Ready ✓")
                                : t("Escrow Locked", "Escrow Locked")}
                            </span>
                            {r.voucherStatus === "issued" && (
                              <button
                                type="button"
                                disabled={busyCode === r.voucherCode}
                                onClick={() => redeem(r.voucherCode)}
                                className="rounded-lg bg-brand-900 px-2 py-0.5 text-[10px] font-bold text-white hover:bg-brand-800"
                              >
                                {t("ตัดสิทธิ์", "Redeem")}
                              </button>
                            )}
                            {r.magicToken && (
                              <a
                                href={`/operator/run/${r.magicToken}`}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-0.5 rounded-lg border border-stone-hairline bg-white px-2 py-0.5 text-[10px] font-bold text-brand-800 hover:bg-linen"
                              >
                                Magic Link <ExternalLink className="h-2.5 w-2.5" />
                              </a>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Wave 2 Multi-Island Launch Intelligence (from Live Waitlist Demand) */}
          {wave2.length > 0 && (
            <Card className="p-5">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-extrabold text-brand-900">
                    {t(
                      "Wave 2 Multi-Island Launch Insights (จากยอดลงชื่อ Waitlist จริง)",
                      "Wave 2 Multi-Island Expansion Demand (Live Waitlist)",
                    )}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {t(
                      "จัดลำดับความพร้อมในการเปิดเกาะถัดไป (เกาะเต่า / เกาะกูด / พะงัน / พีพี) จากความต้องการจริงของลูกค้า",
                      "Ranks Wave 2 island readiness (Koh Tao / Koh Kood / Phangan / Phi Phi) by real guest waitlist demand.",
                    )}
                  </p>
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {wave2.map((w) => (
                  <div key={w.routeId} className="rounded-2xl border border-stone-hairline bg-linen/60 p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-extrabold text-brand-900">{lang === "th" ? w.islandTh : w.islandEn}</p>
                      <span className="rounded-full bg-brand-900/10 px-2 py-0.5 text-[10px] font-extrabold text-brand-900">
                        Wave {w.wave}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-500">{w.provinceEn}</p>
                    <div className="mt-2.5 flex items-baseline justify-between text-xs">
                      <span className="font-extrabold text-brand-800 tabular">
                        {w.signups} / {w.launchTarget} {t("รายชื่อ", "signups")}
                      </span>
                      <span className="font-bold text-slate-500 tabular">{w.readinessPct}%</span>
                    </div>
                    <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-stone-200">
                      <div
                        className="h-full rounded-full bg-coral-500 transition-all"
                        style={{ width: `${Math.max(4, w.readinessPct)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </>
      )}
    </div>
  );
}

/**
 * SEATOO v10.1 Phase 3 — Backoffice Curated Catalog & Floor Margin / Quota Overview.
 */
export function MarketplaceCatalogPanel() {
  const { t, lang } = useT();
  const [verified, setVerified] = useState<(VerifiedRating & { slug: string })[]>([]);
  const [ratingsError, setRatingsError] = useState<string | null>(null);
  // Ratings come only from the server (`withVerifiedRatings`, ≥5 verified reviews) — the domain list has none.
  const loadRatings = useCallback(async () => {
    const r = await callApi<{ items?: (VerifiedRating & { slug: string })[] }>("/api/v1/catalog?route=lipe");
    if (r.ok && Array.isArray(r.data.items)) {
      setVerified(r.data.items);
      setRatingsError(null);
    } else {
      setRatingsError(r.ok ? "server_error" : r.error);
    }
  }, []);
  useEffect(() => {
    void loadRatings();
  }, [loadRatings]);
  const items = mergeRatings(listCatalog({ route: "lipe", includeUnsigned: true }), verified);
  const onSaleCount = items.filter((i) => i.bookable).length;

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-extrabold text-brand-900">
          {t(`Curated Marketplace Catalog (${items.length} แพ็กเกจเกาะหลีเป๊ะ)`, `Curated Marketplace Catalog (${items.length} items)`)}
        </h2>
        <p className="text-xs text-slate-500">
          {t(
            "มาตรฐาน Curated Depth (1–2 ผู้ให้บริการดีที่สุดต่อหมวด) พร้อม Net-Rate Floor Margin และสถานะ Instant / Request",
            "Curated Depth governance (1–2 vetted operators per type) with Net-Rate Floor Margins & confirmation mode.",
          )}
        </p>
        <p className="mt-1 text-xs font-semibold text-slate-700" data-testid="catalog-sale-summary">
          {t(`เปิดขาย ${onSaleCount} จาก ${items.length} รายการ`, `${onSaleCount} of ${items.length} items on sale`)}
        </p>
        <p className="mt-0.5 text-[11px] text-slate-500">
          {t(
            "จะเปิดขายรายการใด: เซ็นสัญญาพาร์ตเนอร์ก่อน แล้ว PM เพิ่ม slug ใน BOOKABLE_SLUGS",
            "To open an item for sale: sign the partner contract, then PM adds its slug to BOOKABLE_SLUGS.",
          )}
        </p>
      </div>

      {ratingsError && (
        <LoadErrorCard
          error={ratingsError}
          onRetry={() => void loadRatings()}
          what={t("โหลดรีวิวที่ยืนยันแล้วไม่สำเร็จ — ดาวด้านล่างอาจไม่ครบ", "Could not load verified reviews — ratings below may be missing")}
        />
      )}

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-stone-hairline bg-linen text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">{t("สินค้า / แพ็กเกจ", "Catalog Item")}</th>
                <th className="px-4 py-3">{t("สถานะการขาย", "Sale status")}</th>
                <th className="px-4 py-3">{t("หมวด", "Pillar")}</th>
                <th className="px-4 py-3">{t("การยืนยัน", "Mode")}</th>
                <th className="px-4 py-3 text-right">{t("ราคาเริ่ม", "From")}</th>
                <th className="px-4 py-3 text-right">{t("เป้า Margin", "Target Margin")}</th>
                <th className="px-4 py-3">
                  {SHOW_MARKETPLACE_TABS ? t("หน้าขาย & iCal Sync", "Storefront & iCal Sync") : t("หน้าขาย", "Storefront")}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-hairline">
              {items.map((item) => {
                const sale = saleStatus(item, t);
                return (
                  <tr key={item.slug} className="hover:bg-linen/50">
                    <td className="px-4 py-3">
                      <p className="font-bold text-brand-900">{loc(item.title, lang)}</p>
                      <p className="text-[11px] text-slate-500">
                        {item.options.length} {t("ตัวเลือก", "options")} · {ratingLabel(item, t)}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        data-sale-status={sale.status}
                        className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ring-inset"
                        style={{
                          color: sale.color,
                          backgroundColor: `color-mix(in srgb, ${sale.color} 10%, white)`,
                          ["--tw-ring-color" as string]: `color-mix(in srgb, ${sale.color} 25%, white)`,
                        }}
                      >
                        <span className="h-1.5 w-1.5 rounded-full bg-current" />
                        {sale.text}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold text-white ${
                          item.kind === "transfer" ? "bg-brand-900" : item.kind === "activity" ? "bg-[#0D7377]" : "bg-[#9A6329]"
                        }`}
                      >
                        {item.kind.toUpperCase()}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1 font-bold text-slate-700">
                        <ShieldCheck className={`h-3.5 w-3.5 ${item.confirmation === "instant" ? "text-emerald-600" : "text-amber-600"}`} />
                        {item.confirmation === "instant" ? "Instant" : "Request (30m SLA)"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-extrabold text-brand-900 tabular">{thb(item.priceFrom)}</td>
                    <td className="px-4 py-3 text-right font-bold text-emerald-700 tabular">
                      {Math.round(PILLAR_MARGIN_RATE[item.kind] * 100)}%
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <a
                          href={`/item/${item.slug}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 font-bold text-brand-700 hover:underline"
                        >
                          PDP <ExternalLink className="h-3 w-3" />
                        </a>
                        {SHOW_MARKETPLACE_TABS && item.kind === "stay" && item.resortSlug && (
                          <a
                            href={`/api/v1/ical/${item.resortSlug}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 rounded-md border border-stone-hairline bg-linen px-2 py-0.5 text-[10px] font-bold text-brand-900 hover:bg-brand-50"
                          >
                            iCal (.ics)
                          </a>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
