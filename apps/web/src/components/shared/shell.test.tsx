import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { colors, label, toneOf } from "@seatoo/design-tokens";
import { SUPPORT_WHATSAPP } from "@seatoo/domain/contact";
import { ROUTES } from "@seatoo/domain/routes";

const state = { lang: "th" as "th" | "en", cartLines: 0, pathname: "/" };

vi.mock("next/navigation", () => ({
  usePathname: () => state.pathname,
  useRouter: () => ({ push: () => {}, refresh: () => {} }),
}));
vi.mock("@/components/shared/providers", () => ({
  useT: () => ({
    lang: state.lang,
    t: (th: string, en: string) => (state.lang === "en" ? en : th),
    l: (x: { th: string; en: string }) => (state.lang === "en" ? x.en : x.th),
    setLang: () => {},
  }),
  useCurrency: () => ({ currency: "THB", setCurrency: () => {}, money: (n: number) => `฿${n}` }),
  useSessionUser: () => ({ user: null, setUser: () => {} }),
  useAuthModal: () => ({ open: false, openAuth: () => {}, closeAuth: () => {} }),
  useToast: () => () => {},
}));
vi.mock("@/components/shared/cart-provider", () => ({
  useCart: () => ({ hydrated: true, evaluation: { lines: Array.from({ length: state.cartLines }) } }),
  FloatingCartPill: () => null,
}));

const { Header, Footer, headerLinks } = await import("./shell");
const { IslandCard, SectionHeader, StatusBadge } = await import("./ui");
const { langFromSearch } = await vi.importActual<typeof import("./providers")>("./providers");

beforeEach(() => {
  state.lang = "th";
  state.cartLines = 0;
  state.pathname = "/";
});

describe("header (W-1)", () => {
  it("has four links + Book, nothing else in the main nav", () => {
    const th = headerLinks((a) => a).map((l) => [l.href, l.label]);
    expect(th).toEqual([
      ["/islands", "เกาะ"],
      ["/how-it-works", "ใช้งานยังไง"],
      ["/journal", "คู่มือ"],
      ["/account", "ทริปของฉัน"],
    ]);
    const html = renderToStaticMarkup(<Header />);
    expect(html).toContain('data-testid="header-book"');
    expect(html).toContain('href="/book"');
    expect(html).toContain(label("action.book_now", "th"));
    for (const moved of ["/guarantee", "/planner", "/for-resorts"]) expect(html).not.toContain(`href="${moved}"`);
  });

  it("shows the cart only when it has items", () => {
    expect(renderToStaticMarkup(<Header />)).not.toContain('href="/cart"');
    state.cartLines = 2;
    expect(renderToStaticMarkup(<Header />)).toContain('href="/cart"');
  });

  it("hides Book on /book itself", () => {
    state.pathname = "/book";
    expect(renderToStaticMarkup(<Header />)).not.toContain('data-testid="header-book"');
  });

  it("puts currency, language and sign-in in the desktop-only group (phone: in the ☰ menu)", () => {
    const html = renderToStaticMarkup(<Header />);
    const desktop = html.indexOf('class="hidden items-center gap-2 lg:flex"');
    expect(desktop).toBeGreaterThan(-1);
    const book = html.indexOf('data-testid="header-book"');
    const group = html.slice(desktop, book);
    expect(group).toContain("currency-desktop");
    expect(group).toContain(label("action.sign_in", "th"));
    expect(group).toContain("English");
  });
});

describe("footer (W-1)", () => {
  it("lists live + soon islands from ROUTES, help with WhatsApp, and the moved links", () => {
    const html = renderToStaticMarkup(<Footer />);
    for (const r of ROUTES.filter((x) => x.status !== "info")) expect(html).toContain(`href="/islands/${r.id}"`);
    expect(html).not.toContain('href="/islands/chang"');
    expect(html).toContain('href="/islands"');
    expect(html).toContain(`href="${SUPPORT_WHATSAPP}"`);
    expect(html).toContain("092-390-5464");
    for (const p of ["/how-it-works", "/guarantee", "/planner", "/for-resorts", "/journal", "/account", "/terms", "/privacy"]) {
      expect(html).toContain(`href="${p}"`);
    }
  });

  it("English footer has no Thai and vice versa for the headings", () => {
    state.lang = "en";
    const html = renderToStaticMarkup(<Footer />);
    expect(html).toContain("Islands");
    expect(html).toContain("Help");
    expect(html).not.toMatch(/ช่วยเหลือ|เกาะทั้งหมด/);
  });
});

describe("design-system primitives (W-1)", () => {
  it("StatusBadge: words and colour from tokens", () => {
    for (const status of ["live", "soon", "info"] as const) {
      const html = renderToStaticMarkup(<StatusBadge status={status} lang="th" />);
      expect(html).toContain(label(`route.${status}`, "th"));
      expect(html).toContain(`data-status="${status}"`);
      expect(html).toContain(toneOf("route", status));
    }
    expect(toneOf("route", "live")).toBe(colors.ok);
  });

  it("IslandCard: photo when given, a clean no-photo card otherwise", () => {
    const withPhoto = renderToStaticMarkup(
      <IslandCard
        id="lipe"
        href="/islands/lipe"
        name="เกาะหลีเป๊ะ"
        sub="บินลง หาดใหญ่ (HDY)"
        status="live"
        lang="th"
        image="/images/dest-koh-lipe.jpg"
      />,
    );
    expect(withPhoto).toContain('src="/images/dest-koh-lipe.jpg"');
    expect(withPhoto).toContain('href="/islands/lipe"');
    expect(withPhoto).toContain("aspect-[4/3]");
    const noPhoto = renderToStaticMarkup(
      <IslandCard id="mak" href="/islands/mak" name="Koh Mak" sub="Fly into Trat (TDX)" status="soon" lang="en" image={null} />,
    );
    expect(noPhoto).not.toContain("<img");
    expect(noPhoto).toContain("data-no-photo");
    expect(noPhoto).toContain("Koh Mak");
    expect(noPhoto).toContain(label("route.soon", "en"));
  });

  it("SectionHeader renders eyebrow, title and sub", () => {
    const html = renderToStaticMarkup(<SectionHeader eyebrow="E" title="T" sub="S" as="h1" />);
    expect(html).toMatch(/<p[^>]*>E<\/p><h1[^>]*>T<\/h1><p[^>]*>S<\/p>/);
  });
});

describe("?lang= (W-1)", () => {
  it("reads en / th and ignores anything else", () => {
    expect(langFromSearch("?lang=en")).toBe("en");
    expect(langFromSearch("?x=1&lang=th")).toBe("th");
    expect(langFromSearch("?lang=fr")).toBeNull();
    expect(langFromSearch("")).toBeNull();
  });
});
