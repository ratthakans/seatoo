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
      "จองรถ–เรือไป–กลับ สนามบินหาดใหญ่ → ปากบารา → เกาะหลีเป๊ะ · ตั๋วรถตู้ สปีดโบ๊ท และเรือข้ามเกาะอื่นๆ สอบถามทาง WhatsApp",
      "Book the Hat Yai airport → Pak Bara → Koh Lipe round trip · ask on WhatsApp about other vans, speedboats and island-hopping ferries.",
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
              "จองออนไลน์ได้ตอนนี้: รถ–เรือ HDY → ปากบารา → หลีเป๊ะ ไป–กลับ (Door-to-Beach) · ตั๋วเที่ยวเดียวและเส้นทางอื่น สอบถามทาง WhatsApp",
              "Book online now: the HDY → Pak Bara → Koh Lipe door-to-beach round trip · one-way tickets and other routes: ask on WhatsApp.",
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
