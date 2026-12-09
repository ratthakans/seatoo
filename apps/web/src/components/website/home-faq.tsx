"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { useT } from "@/components/shared/providers";
import { cn } from "@/components/shared/ui";
import { HOME_FAQS, type FaqItem } from "./home-faq-data";

export function HomeFaq({ items = HOME_FAQS }: { items?: FaqItem[] }) {
  const { l } = useT();
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <div className="divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white">
      {items.map((item, idx) => {
        const open = openIdx === idx;
        return (
          <div key={idx}>
            <button
              type="button"
              onClick={() => setOpenIdx(open ? null : idx)}
              aria-expanded={open}
              className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
            >
              <span className="text-sm font-semibold text-slate-900 sm:text-base">{l(item.q)}</span>
              <ChevronDown className={cn("h-5 w-5 shrink-0 text-slate-400 transition", open && "rotate-180")} />
            </button>
            {/* Always in the DOM (hidden when closed) so the answer matches the FAQPage JSON-LD. */}
            <div hidden={!open} className="px-5 pb-4 text-sm leading-relaxed text-slate-600">
              {l(item.a)}
            </div>
          </div>
        );
      })}
    </div>
  );
}
