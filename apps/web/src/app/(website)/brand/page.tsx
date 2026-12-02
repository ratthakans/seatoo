import { SiteShell } from "@/components/shared/shell";
import {
  F3MarkAndaman,
  F3MarkEditorial,
  F3MarkLagoon,
  F3Wordmark,
} from "@/components/shared/f3-logo-variants";
import { Card } from "@/components/shared/ui";

const OPTIONS = [
  {
    id: "F3-1",
    name: "Andaman Turquoise & Sunset Coral",
    subtitle: "ทะเลหลีเป๊ะสดใส ระดับ Global Travel Platform (Airbnb / Cathay feel)",
    swatches: [
      { hex: "#063349", label: "Deep Ocean" },
      { hex: "#19B5C6", label: "Andaman Turquoise" },
      { hex: "#FF8A65", label: "Sunset Coral" },
      { hex: "#E85234", label: "Reef Coral" },
    ],
    Mark: F3MarkAndaman,
    wordColor: "text-[#063349]",
    darkBg: "bg-[#052638]",
  },
  {
    id: "F3-2",
    name: "Aegean Cobalt & Golden Apricot",
    subtitle: "หรูหรา Editorial ริมทะเล (Aman / Belmond / Condé Nast feel)",
    swatches: [
      { hex: "#0A2E5C", label: "Marine Cobalt" },
      { hex: "#2EC4B6", label: "Seafoam Aqua" },
      { hex: "#F6BD60", label: "Golden Apricot" },
      { hex: "#E76F51", label: "Terracotta" },
    ],
    Mark: F3MarkEditorial,
    wordColor: "text-[#0A2E5C]",
    darkBg: "bg-[#0A2547]",
  },
  {
    id: "F3-3",
    name: "Deep Lagoon Reef & Pearl",
    subtitle: "สุขุม พรีเมียม สะอาดตา เหมือนน้ำทะเลลึกฝั่งอันดามัน (Stripe / Eco-Luxury feel)",
    swatches: [
      { hex: "#042A33", label: "Deep Lagoon" },
      { hex: "#12808E", label: "Reef Teal" },
      { hex: "#5EEAD4", label: "Luminous Sea" },
      { hex: "#FF7E5F", label: "Coral Glow" },
    ],
    Mark: F3MarkLagoon,
    wordColor: "text-[#063C47]",
    darkBg: "bg-[#042A33]",
  },
];

export default function BrandLogoShowcasePage() {
  return (
    <SiteShell>
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 space-y-10">
        <div className="max-w-2xl space-y-2">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-brand-700">
            SEATOO BRAND IDENTITY · F3 EVOLUTION
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-neutral-900 sm:text-4xl">
            ตัวเลือกโลโก้ F3 (กระเบนราหู + ดวงอาทิตย์ + เกลียวคลื่นทะเล)
          </h1>
          <p className="text-sm text-neutral-600 sm:text-base">
            เปรียบเทียบ 3 ชุดสีและมิติความเป็นทะเลในรูปแบบ Vector SVG คมชัดจริง ทั้ง App Icon พื้นสว่าง/เข้ม, โลโก้แนวนอน และขนาดเล็กบน Navbar / Favicon
          </p>
        </div>

        <div className="space-y-8">
          {OPTIONS.map((opt) => {
            const Mark = opt.Mark;
            return (
              <Card key={opt.id} className="overflow-hidden border-[#e7e2d8]">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#e7e2d8] bg-[#f8f6f1] px-6 py-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-brand-900 px-2.5 py-0.5 text-xs font-bold text-white">
                        {opt.id}
                      </span>
                      <h2 className="text-lg font-bold text-neutral-900">{opt.name}</h2>
                    </div>
                    <p className="mt-0.5 text-xs text-neutral-600">{opt.subtitle}</p>
                  </div>

                  {/* Color Swatches */}
                  <div className="flex flex-wrap items-center gap-2">
                    {opt.swatches.map((sw) => (
                      <div key={sw.hex} className="flex items-center gap-1.5 rounded-full border border-[#e7e2d8] bg-white px-2.5 py-1 text-[11px]">
                        <span className="h-3.5 w-3.5 rounded-full" style={{ backgroundColor: sw.hex }} />
                        <span className="font-mono font-semibold text-neutral-700">{sw.hex}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Light & Dark Presentations */}
                <div className="grid md:grid-cols-2">
                  {/* Light / Warm Linen Showcase */}
                  <div className="flex flex-col items-center justify-center gap-7 bg-[#faf8f4] p-8 sm:p-10">
                    <div className="flex items-center gap-6">
                      <Mark surface="light" className="h-20 w-20 shadow-sm" />
                      <Mark surface="dark" className="h-20 w-20 shadow-md" />
                    </div>
                    <div className="flex items-center gap-3.5">
                      <Mark surface="bare" className="h-14 w-14" />
                      <F3Wordmark colorClass={opt.wordColor} sizeClass="text-4xl" />
                    </div>
                    <div className="flex items-center gap-4 text-xs text-neutral-500">
                      <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#e7e2d8] bg-white px-3 py-1.5">
                        <Mark surface="dark" className="h-5 w-5" />
                        <span className="font-bold text-neutral-900">seatoo</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#e7e2d8] bg-white px-2.5 py-1.5">
                        <Mark surface="dark" className="h-4 w-4" />
                        <span>16px Favicon</span>
                      </span>
                    </div>
                  </div>

                  {/* Dark Ocean Showcase */}
                  <div className={`flex flex-col items-center justify-center gap-7 p-8 sm:p-10 text-white ${opt.darkBg}`}>
                    <div className="flex items-center gap-4">
                      <Mark surface="dark" className="h-16 w-16" />
                      <F3Wordmark colorClass="text-white" sizeClass="text-4xl" />
                    </div>
                    <p className="text-xs text-white/70">
                      ตัวอย่างบน Boarding Pass / Hero / App Splash Screen
                    </p>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      </div>
    </SiteShell>
  );
}
