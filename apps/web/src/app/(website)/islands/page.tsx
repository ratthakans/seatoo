import type { Metadata } from "next";
import { loc } from "@seatoo/domain/format";
import { ROUTES } from "@seatoo/domain/routes";
import { getT } from "@/lib/session";
import { SiteShell } from "@/components/shared/shell";
import { IslandCard, SectionHeader } from "@/components/shared/ui";
import { SECTION_Y, TYPE } from "@/components/shared/type-scale";
import { islandStatusLabel, groupRoutes } from "@/components/website/island-status";
import { airportLine, islandHref, islandPhoto } from "@/components/website/islands";
import { siteUrl } from "@/components/website/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  const title = t("เกาะทั้งหมด", "All islands");
  const description = t(
    "เกาะที่ SEATOO พาไป: จองได้วันนี้ เกาะที่กำลังจะเปิด และข้อมูลการเดินทาง ลงเครื่องแล้วถึงเกาะ ในตั๋วเดียว",
    "The islands SEATOO goes to: bookable today, opening soon, and travel info. Land, and we get you to the island — one ticket.",
  );
  return { title, description, alternates: { canonical: `${siteUrl()}/islands` } };
}

/** W-2: every island in `routes.ts`, grouped live → soon → info. */
export default async function IslandsPage() {
  const { lang, t } = await getT();
  const groups = groupRoutes(ROUTES);
  const sections = [
    { status: "live" as const, routes: groups.live, sub: t("จองและจ่ายออนไลน์ได้เลย", "Book and pay online now.") },
    {
      status: "soon" as const,
      routes: groups.soon,
      sub: t("ยังไม่เปิดจอง ลงชื่อไว้ เราแจ้งคุณเมื่อเปิด", "Not open yet — leave your contact and we'll tell you when it opens."),
    },
    {
      status: "info" as const,
      routes: groups.info,
      sub: t("ข้อมูลการเดินทางเท่านั้น ไม่มีการจอง", "Travel information only — not booked through SEATOO."),
    },
  ].filter((s) => s.routes.length > 0);

  return (
    <SiteShell>
      <div className={`mx-auto max-w-6xl px-4 sm:px-6 ${SECTION_Y}`}>
        <SectionHeader
          as="h1"
          title={t("เกาะทั้งหมด", "All islands")}
          sub={t(
            "เลือกเกาะ ดูว่าไปยังไง และจองได้หรือยัง วันนี้เปิดจองเกาะหลีเป๊ะ เกาะอื่นกำลังตามมา",
            "Pick an island to see how to get there and whether it's bookable. Koh Lipe is open today; more islands are on the way.",
          )}
        />
        <div className="space-y-12">
          {sections.map((s) => (
            <section key={s.status} aria-labelledby={`islands-${s.status}`} data-testid={`islands-${s.status}`}>
              <h2 id={`islands-${s.status}`} className={`${TYPE.h2} text-slate-900`}>
                {islandStatusLabel(s.status, lang)}
              </h2>
              <p className="mb-4 mt-1 text-sm text-slate-600">{s.sub}</p>
              <ul className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
                {s.routes.map((r) => (
                  <li key={r.id} className="min-w-0">
                    <IslandCard
                      id={r.id}
                      href={islandHref(r.id)}
                      name={loc(r.island, lang)}
                      sub={airportLine(r, lang)}
                      status={r.status}
                      lang={lang}
                      image={islandPhoto(r.id)}
                      className="h-full"
                    />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </SiteShell>
  );
}
