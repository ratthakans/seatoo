import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { Lang } from "@seatoo/domain/types";

const ctx = vi.hoisted(() => ({ lang: "th" as Lang }));
vi.mock("@/components/shared/providers", () => ({
  useT: () => ({
    lang: ctx.lang,
    t: (th: string, en: string) => (ctx.lang === "en" ? en : th),
    l: (x: { th: string; en: string }) => (ctx.lang === "en" ? x.en : x.th),
  }),
}));

const { MaskedNotice } = await import("./booking-ticket");
const { CartStaleNotice } = await import("./cart-stale-notice");

describe("masked ticket (A2)", () => {
  it("shows the privacy note, a sign-in link and the phone form — no circular 'open the WhatsApp link'", () => {
    ctx.lang = "en";
    const html = renderToStaticMarkup(<MaskedNotice code="SEA-1234" phone="" onPhone={() => {}} />);
    expect(html).toContain('data-testid="ticket-masked"');
    expect(html).toContain("Some details are hidden for privacy.");
    expect(html).toContain('data-testid="ticket-phone-form"');
    expect(html).toContain('type="tel"');
    expect(html).toContain(`href="/login?next=${encodeURIComponent("/booking/SEA-1234")}"`);
    expect(html).not.toContain("WhatsApp");
  });

  it("is Thai on Thai pages, and confirms once a phone is set", () => {
    ctx.lang = "th";
    const html = renderToStaticMarkup(<MaskedNotice code="SEA-1234" phone="0812345678" onPhone={() => {}} />);
    expect(html).toContain("เพื่อความเป็นส่วนตัว");
    expect(html).toContain("เบอร์โทรที่ใช้จอง");
    expect(html).toContain('role="status"');
    expect(html).not.toMatch(/Sign in|Phone you booked/);
  });
});

describe("cart with an item that can't be booked any more (A2)", () => {
  it("shows 'no longer available — ask us on WhatsApp' with no name or price", async () => {
    const { findCatalogItem } = await import("@seatoo/domain/marketplace");
    const { splitCart } = await import("@/components/website/cart-rules");
    const hidden = findCatalogItem("stay-idyllic-concept")!;
    expect(hidden).toBeDefined();
    const { stale, payable } = splitCart([
      { id: "h", itemSlug: hidden.slug, optionId: hidden.options[0]?.id ?? "x", date: "2030-01-16", pax: 2 },
    ]);
    expect(payable).toEqual([]);
    expect(stale.map((x) => x.input.id)).toEqual(["h"]);
    expect(stale[0].item).toBeUndefined(); // guest view: unsigned stays don't exist for guests

    const en = renderToStaticMarkup(<CartStaleNotice stale={stale} lang="en" onRemove={() => {}} />);
    expect(en).toContain("No longer available — ask us on WhatsApp");
    expect(en).not.toContain(hidden.title.en);
    expect(en).not.toContain(hidden.slug);
    expect(en).not.toContain("฿");
    const th = renderToStaticMarkup(<CartStaleNotice stale={stale} lang="th" onRemove={() => {}} />);
    expect(th).toContain("ไม่มีให้จองแล้ว");
    expect(th).not.toContain(hidden.title.th);
    expect(renderToStaticMarkup(<CartStaleNotice stale={[]} lang="en" onRemove={() => {}} />)).toBe("");
  });
});
