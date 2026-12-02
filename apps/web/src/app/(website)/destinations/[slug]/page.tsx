import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Calendar, Clock, MapPin, Users, Waves } from "lucide-react";
import { EXPERIENCES, RENTALS, STAYS, findDestination } from "@seatoo/domain/catalog";
import { readDb } from "@seatoo/server/db";
import { loc, thb } from "@seatoo/domain/format";
import { getT } from "@/lib/session";
import { SiteShell } from "@/components/shared/shell";
import { RentalGrid, StayFilterGrid, WaitlistForm } from "@/components/website/destination-widgets";
import { Badge, Button, Card, Img, Rating } from "@/components/shared/ui";

export const dynamic = "force-dynamic";

export default async function DestinationPage(props: { params: Promise<{ slug: string }> }) {
  const { slug } = await props.params;
  const dest = findDestination(slug);
  if (!dest) notFound();

  const { lang, t } = await getT();
  const db = readDb();
  const advisory = db.advisories.find((a) => a.destination === slug);
  const experiences = EXPERIENCES.filter((e) => e.destination === slug);
  const stays = STAYS.filter((s) => s.destination === slug);

  return (
    <SiteShell>
      {/* Hero */}
      <section className="relative h-72 sm:h-96 overflow-hidden bg-brand-900">
        <Img src={dest.image} alt={loc(dest.name, lang)} className="h-full w-full" />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/35 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 mx-auto max-w-6xl px-4 pb-8 sm:px-6">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={dest.status === "live" ? "success" : "neutral"} dot={dest.status === "live"}>
              {dest.status === "live" ? t("เปิดจองแล้ว", "Available now") : t("เปิดจองเร็วๆ นี้", "Opening soon")}
            </Badge>
            <span className="text-xs font-medium text-white/80">{loc(dest.province, lang)}</span>
          </div>
          <h1 className="mt-2 text-3xl font-bold text-white sm:text-4xl">{loc(dest.name, lang)}</h1>
          <p className="mt-1 max-w-2xl text-sm text-white/85 sm:text-base">{loc(dest.tagline, lang)}</p>
        </div>
      </section>

      <div className="mx-auto max-w-6xl space-y-12 px-4 py-10 sm:px-6">
        {/* Quick facts + Waitlist or Book CTA */}
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-8 space-y-4">
            <p className="text-base leading-relaxed text-slate-700">{loc(dest.description, lang)}</p>
            <div className="grid grid-cols-3 gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm">
              <div>
                <div className="flex items-center gap-1.5 text-xs text-slate-500">
                  <MapPin className="h-3.5 w-3.5" /> {t("เส้นทางหลัก", "Gateway")}
                </div>
                <div className="mt-1 font-semibold text-slate-900">{loc(dest.gateway, lang)}</div>
              </div>
              <div>
                <div className="flex items-center gap-1.5 text-xs text-slate-500">
                  <Clock className="h-3.5 w-3.5" /> {t("ระยะเวลา", "Travel time")}
                </div>
                <div className="mt-1 font-semibold text-slate-900">{loc(dest.travelTime, lang)}</div>
              </div>
              <div>
                <div className="flex items-center gap-1.5 text-xs text-slate-500">
                  <Calendar className="h-3.5 w-3.5" /> {t("ฤดูกาลท่องเที่ยว", "Best season")}
                </div>
                <div className="mt-1 font-semibold text-slate-900">{loc(dest.bestSeason, lang)}</div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-4">
            {dest.status === "live" ? (
              <Card className="p-5 space-y-4">
                <div>
                  <div className="text-xs text-slate-500">{t("รถรับส่ง + สปีดโบ๊ท + หางยาวหน้าหาด", "Van + Speedboat + Beach longtail")}</div>
                  <div className="mt-0.5 text-2xl font-bold text-slate-900 tabular">
                    {t("เริ่มต้น", "From")} {thb(dest.startingPrice)}
                    <span className="text-sm font-normal text-slate-500"> / {t("ท่าน", "pax")}</span>
                  </div>
                </div>
                <Button href="/search?to=koh-lipe" variant="accent" block>
                  {t("ค้นหารอบรถและเรือ", "Search transfers")}
                  <ArrowRight className="h-4 w-4" />
                </Button>
                {advisory && (
                  <div className="rounded-xl bg-slate-50 p-3 text-xs">
                    <div className="flex items-center gap-1.5 font-semibold text-slate-800">
                      <Waves className="h-3.5 w-3.5 text-brand-700" />
                      {t("สภาพทะเลวันนี้", "Sea conditions today")} · {advisory.wave}
                    </div>
                    <p className="mt-1 text-slate-600">{loc(advisory.note, lang)}</p>
                  </div>
                )}
              </Card>
            ) : (
              <Card className="p-5 space-y-3">
                <h2 className="text-base font-semibold text-slate-900">
                  {t(`รับแจ้งเตือนเมื่อ ${dest.name.th} เปิดจอง`, `Get notified when ${dest.name.en} launches`)}
                </h2>
                <p className="text-xs text-slate-500">
                  {t("ลงทะเบียนรับสิทธิ์ส่วนลดพิเศษสำหรับการจองรอบแรก", "Sign up for early access and launch pricing.")}
                </p>
                <WaitlistForm destination={dest.slug} />
              </Card>
            )}
          </div>
        </div>

        {dest.status === "live" && (
          <>
            {/* Experiences */}
            <section>
              <h2 className="mb-5 text-xl font-bold text-slate-900">{t("ทริปและกิจกรรม", "Experiences")}</h2>
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {experiences.map((exp) => (
                  <Link
                    key={exp.slug}
                    href={`/experiences/${exp.slug}`}
                    className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card transition hover:-translate-y-0.5 hover:shadow-pop"
                  >
                    <div className="relative aspect-[3/2] bg-slate-100">
                      <Img src={exp.image} alt={loc(exp.title, lang)} className="h-full w-full" />
                      {exp.splittable && (
                        <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-2 py-0.5 text-[11px] font-semibold text-slate-800">
                          <Users className="h-3 w-3 text-brand-700" /> {t("หารได้", "Splittable")}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-1 flex-col p-4">
                      <Rating value={exp.rating} reviews={exp.reviews} className="text-xs" />
                      <h3 className="mt-1.5 text-sm font-semibold text-slate-900 group-hover:text-brand-800">{loc(exp.title, lang)}</h3>
                      <div className="mt-auto pt-3 text-sm font-bold text-slate-900 tabular">
                        {thb(exp.price)}{" "}
                        <span className="text-xs font-normal text-slate-500">
                          / {exp.priceUnit === "boat" ? t("ลำ", "boat") : t("ท่าน", "pax")}
                        </span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </section>

            {/* Stays with Beach Filter */}
            <section>
              <h2 className="mb-4 text-xl font-bold text-slate-900">{t("ที่พักติดหน้าหาด", "Beachfront stays")}</h2>
              <StayFilterGrid stays={stays} />
            </section>

            {/* Rentals */}
            <section>
              <div className="mb-5">
                <h2 className="text-xl font-bold text-slate-900">{t("เช่าอุปกรณ์ดำน้ำส่งถึงหน้าหาด", "Sanitised gear rental")}</h2>
                <p className="mt-1 text-sm text-slate-500">
                  {t("ซีลถุงฆ่าเชื้อส่งไปกับเรือหางยาว ไม่ต้องพกมาจากบ้าน", "Cleaned, sealed and delivered on your longtail — travel light")}
                </p>
              </div>
              <RentalGrid items={RENTALS} disabledIds={db.rentalOff} />
            </section>
          </>
        )}
      </div>
    </SiteShell>
  );
}
