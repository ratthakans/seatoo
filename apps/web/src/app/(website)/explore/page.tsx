import type { Metadata } from "next";
import type { CatalogKind } from "@seatoo/domain/marketplace";
import { isRouteId, type RouteId } from "@seatoo/domain/routes";
import { getT } from "@/lib/session";
import { SiteShell } from "@/components/shared/shell";
import { MarketplaceExplorer } from "@/components/website/marketplace-explorer";
import { Kicker } from "@/components/website/marketing";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return {
    title: t("สำรวจแพ็กเกจทะเล — ตั๋วรถ–เรือ ที่พัก ดำน้ำ ล่องเรือ", "Explore Sea Marketplace — Transfers, Stays, Diving & Boats"),
    description: t(
      "จองตั๋วรถ–เรือสนามบินหาดใหญ่–เกาะหลีเป๊ะ ที่พักสายทะเล และแพ็กเกจดำน้ำ ล่องเรือหางยาว คายัค ในที่เดียว",
      "Book Hat Yai–Koh Lipe transfers, curated coastal stays, and vetted snorkeling, diving & private boat trips in one marketplace.",
    ),
  };
}

const VALID_KINDS = new Set<CatalogKind>(["transfer", "stay", "activity"]);

export default async function ExploreMarketplacePage(props: {
  searchParams: Promise<{ kind?: string | string[]; route?: string | string[]; zone?: string | string[] }>;
}) {
  const sp = await props.searchParams;
  const rawKind = Array.isArray(sp.kind) ? sp.kind[0] : sp.kind;
  const initialKind: CatalogKind | "all" = rawKind && VALID_KINDS.has(rawKind as CatalogKind) ? (rawKind as CatalogKind) : "all";
  const rawRoute = Array.isArray(sp.route) ? sp.route[0] : sp.route;
  const initialRoute: RouteId = rawRoute && isRouteId(rawRoute) ? rawRoute : "lipe";
  const rawZone = Array.isArray(sp.zone) ? sp.zone[0] : sp.zone;
  const initialZone = rawZone?.trim() || "all";
  const { lang, t } = await getT();

  return (
    <SiteShell>
      <section className="border-b border-stone-hairline bg-linen py-6 sm:py-8">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mb-5 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <Kicker>{t("SEATOO MARKETPLACE", "SEATOO MARKETPLACE")}</Kicker>
              <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-neutral-900 sm:text-3xl">
                {t("ตั๋วรถ–เรือ ที่พักติดหาด และกิจกรรมทางน้ำ", "Transfers, coastal stays & sea experiences")}
              </h1>
            </div>
            <p className="max-w-md text-xs leading-relaxed text-neutral-500 sm:text-right sm:text-sm">
              {t(
                "คัดเฉพาะผู้ให้บริการมาตรฐาน พร้อมรับประกันสภาพอากาศและต่อเรือ",
                "Vetted local captains & beachfront stays — backed by our Weather & Arrival Promise.",
              )}
            </p>
          </div>
          <MarketplaceExplorer lang={lang} initialRoute={initialRoute} initialZone={initialZone} initialKind={initialKind} />
        </div>
      </section>
    </SiteShell>
  );
}
