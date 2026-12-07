import type { Metadata } from "next";
import { addDays } from "@seatoo/domain/clock";
import { today } from "@seatoo/server/db";
import { getT } from "@/lib/session";
import { SiteShell } from "@/components/shared/shell";
import { TransferSearchWidget } from "@/components/website/transfer-search-widget";
import { MarketplaceExplorer } from "@/components/website/marketplace-explorer";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return {
    title: t("ตั๋วรถ–เรือ & รับส่งสนามบิน", "Transfers, Speedboats & Ferries"),
    description: t(
      "จองรถตู้สนามบินหาดใหญ่ สปีดโบ๊ทปากบารา–หลีเป๊ะ และเรือข้ามเกาะ พร้อมรับประกันตกรอบเรือ Seamless Arrival Guarantee",
      "Book Hat Yai airport vans, Pak Bara–Koh Lipe speedboats, and Andaman island-hopping ferries backed by our Seamless Arrival Guarantee.",
    ),
  };
}

export default async function TransfersPage() {
  const { lang, t } = await getT();
  const defaultDate = addDays(today(), 1);
  return (
    <SiteShell>
      <div className="bg-brand-900 py-10 text-white">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand-200">
            {t("ตั๋วเดินทางทะเลอันดามัน", "ANDAMAN TRANSFERS & TICKETS")}
          </p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">
            {t("ตั๋วรถตู้สนามบิน · สปีดโบ๊ท · เรือข้ามเกาะ", "Airport Vans · Speedboats · Island Ferries")}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-brand-100 sm:text-base">
            {t(
              "เลือกเส้นทางต้นทาง–ปลายทางได้ตรงใจ ทั้งแบบ Door-to-Beach ไป–กลับ หรือตั๋วรายต่อเที่ยวเดียว หยิบรวมในตะกร้าทริปเดียวกับดำน้ำและที่พักได้ทันที",
              "Choose door-to-beach round-trip or point-to-point tickets — and combine them in one Trip Cart with diving & island stays.",
            )}
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-6xl space-y-10 px-4 py-8 sm:px-6">
        <TransferSearchWidget lang={lang} defaultDate={defaultDate} />
      </div>

      <MarketplaceExplorer lang={lang} initialKind="transfer" hideTransferWidget />
    </SiteShell>
  );
}
