import Link from "next/link";
import { ArrowLeft, Compass, MessageCircle, Search, Ticket } from "lucide-react";
import { SUPPORT_WHATSAPP } from "@seatoo/domain/contact";
import { getT } from "@/lib/session";
import { SiteShell } from "@/components/shared/shell";
import { RouteGraphic } from "@/components/shared/route-graphic";
import { Button, Card } from "@/components/shared/ui";

export default async function NotFound() {
  const { lang, t } = await getT();
  return (
    <SiteShell>
      <div className="min-h-[calc(100vh-4rem)] bg-linen px-4 py-16 sm:px-6 sm:py-24">
        <Card className="mx-auto max-w-xl overflow-hidden text-center">
          <div className="bg-brand-900 px-6 py-8 text-white">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-brand-200">SEATOO · 404</p>
            <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
              {t("ไม่พบหน้านี้หรือรหัสการจองนี้", "We couldn't find that page or booking")}
            </h1>
            <p className="mt-2 text-sm text-brand-100">
              {t(
                "ลิงก์อาจหมดอายุ หรือพิมพ์รหัสการจองไม่ครบ (เช่น ST-XXXXXX)",
                "The link may have expired, or the booking code might be incomplete (e.g. ST-XXXXXX).",
              )}
            </p>
            <RouteGraphic lang={lang} tone="light" className="mx-auto mt-6 max-w-xs" />
          </div>

          <div className="space-y-4 p-6 sm:p-8">
            <div className="grid gap-2.5 sm:grid-cols-2">
              <Button href="/" variant="primary" block>
                <ArrowLeft className="h-4 w-4" />
                {t("กลับหน้าแรก", "Back to home")}
              </Button>
              <Button href="/planner" variant="accent" block>
                <Compass className="h-4 w-4" />
                {t("เช็กเที่ยวบินไปหลีเป๊ะ", "Check HDY flights")}
              </Button>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-4 pt-2 text-sm">
              <Link href="/account" className="inline-flex items-center gap-1.5 font-medium text-brand-800 hover:underline">
                <Ticket className="h-4 w-4" />
                {t("ค้นหาในทริปของฉัน", "Find in My trips")}
              </Link>
              <Link href="/book" className="inline-flex items-center gap-1.5 font-medium text-brand-800 hover:underline">
                <Search className="h-4 w-4" />
                {t("จองรับ–ส่งใหม่", "New transfer booking")}
              </Link>
              <a
                href={SUPPORT_WHATSAPP}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 font-medium text-emerald-700 hover:underline"
              >
                <MessageCircle className="h-4 w-4" />
                WhatsApp Concierge
              </a>
            </div>
          </div>
        </Card>
      </div>
    </SiteShell>
  );
}
