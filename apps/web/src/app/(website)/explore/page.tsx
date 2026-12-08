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
      <section className="border-b border-stone-hairline bg-linen py-12 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mb-8 max-w-2xl">
            <Kicker>{t("SEATOO MARKETPLACE", "SEATOO MARKETPLACE")}</Kicker>
            <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-neutral-900 sm:text-4xl">
              {t("ตั๋วรถ–เรือ ที่พักติดหาด และกิจกรรมทางน้ำ ครบในที่เดียว", "Transfers, coastal stays & sea experiences — all in one place")}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-neutral-600 sm:text-base">
              {t(
                "เลือกเกาะและโซน/หาดที่อยากไป — คัดเฉพาะผู้ให้บริการมาตรฐาน 1–2 เจ้าที่ดีที่สุดต่อกิจกรรม พร้อมการรับประกันสภาพอากาศและต่อเรือ",
                "Pick your island and beach zone — curated local captains, dive centers & beachfront stays backed by our Weather & Arrival Promise.",
              )}
            </p>
          </div>
          <MarketplaceExplorer lang={lang} initialRoute={initialRoute} initialZone={initialZone} initialKind={initialKind} />
        </div>
      </section>
    </SiteShell>
  );
}
