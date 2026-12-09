import Link from "next/link";
import { ArrowRight, Fish, Sailboat, Sun, UtensilsCrossed, type LucideIcon } from "lucide-react";
import { JOURNAL_ARTICLES, type JournalCategory } from "@seatoo/domain/journal";
import { loc } from "@seatoo/domain/format";
import type { Lang } from "@seatoo/domain/types";
import { Img } from "@/components/shared/ui";
import { lipePhoto } from "./island-status";
import { keepWords } from "./keep-words";
import { SEA_CATEGORIES, seaCategoryHref } from "./sea-categories";

/**
 * V-11: sea-category menu + "what's on the island" cards for the website. Server components —
 * labels come from the journal categories in @seatoo/domain, copy is passed in through `t()`.
 */

type T = (th: string, en: string) => string;

/** Horizontal menu of the six sea categories, each opening the filtered journal. */
export function SeaCategoryNav({ lang, t, current }: { lang: Lang; t: T; current?: JournalCategory | "all" }) {
  return (
    <nav aria-label={t("หมวดทะเล", "Sea guides")} className="border-b border-stone-hairline bg-white">
      <div className="no-scrollbar mx-auto flex max-w-6xl items-center gap-1 overflow-x-auto px-4 py-2 sm:px-6">
        <span className="mr-2 shrink-0 text-xs font-semibold text-neutral-500">{t("ไปทะเล", "The sea")}</span>
        {SEA_CATEGORIES.map((c) => {
          const active = current === c.id;
          return (
            <Link
              key={c.id}
              href={seaCategoryHref(c.id)}
              aria-current={active ? "page" : undefined}
              className={
                active
                  ? "shrink-0 rounded-full bg-brand-900 px-3.5 py-1.5 text-xs font-semibold text-white"
                  : "shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold text-neutral-700 transition hover:bg-linen hover:text-neutral-900"
              }
            >
              {loc(c.label, lang)}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

/** The four "on the island" topics on the home page. */
const ISLAND_TOPICS: { id: JournalCategory; icon: LucideIcon; desc: [string, string] }[] = [
  {
    id: "islands",
    icon: Sun,
    desc: [
      "หาดพัทยา ซันไรส์ ซันเซ็ต และเกาะรอบหลีเป๊ะ เลือกหาดที่ใช่ก่อนเลือกที่พัก",
      "Pattaya, Sunrise and Sunset beaches and the islands around Lipe — pick your beach before your room.",
    ],
  },
  {
    id: "diving",
    icon: Fish,
    desc: [
      "ดำน้ำตื้นรอบเกาะ ดำลึก และฟรีไดฟ์ครั้งแรก รู้ก่อนไปว่าแบบไหนเหมาะกับคุณ",
      "Snorkelling round the islands, scuba and a first freedive — know which suits you before you go.",
    ],
  },
  {
    id: "water",
    icon: Sailboat,
    desc: [
      "พายคายัค SUP และเรือหางยาวไปเกาะใกล้ๆ ไปช่วงไหนทะเลเรียบ",
      "Kayak, SUP and longtails to the nearby islands — and when the water is calm.",
    ],
  },
  {
    id: "food",
    icon: UtensilsCrossed,
    desc: ["ซีฟู้ด ถนนคนเดิน และวิธีเลือกร้านแบบไม่ต้องลุ้น", "Seafood, Walking Street and how to choose where to eat without the guesswork."],
  },
];

export function IslandTopics({ lang, t }: { lang: Lang; t: T }) {
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {ISLAND_TOPICS.map((topic) => {
        const cat = SEA_CATEGORIES.find((c) => c.id === topic.id)!;
        // R-10: the topics are about Koh Lipe — never show another island's photo here.
        const image = lipePhoto(JOURNAL_ARTICLES.find((a) => a.category === topic.id)?.image ?? "/images/hero-lipe.jpg");
        const Icon = topic.icon;
        return (
          <Link key={topic.id} href={seaCategoryHref(topic.id)} className="group flex flex-col">
            <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-linen">
              <Img src={image} alt="" className="h-full w-full transition duration-700 group-hover:scale-105" />
              <span className="absolute left-3 top-3 inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-brand-800">
                <Icon className="h-4 w-4" />
              </span>
            </div>
            <h3 className="mt-4 text-lg font-bold tracking-tight text-neutral-900 group-hover:text-brand-700">{loc(cat.label, lang)}</h3>
            <p className="mt-1 flex-1 text-sm leading-relaxed text-neutral-600">{keepWords(t(...topic.desc))}</p>
            <span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-neutral-900">
              {t("อ่านคู่มือ", "Read the guides")}
              <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
            </span>
          </Link>
        );
      })}
    </div>
  );
}
