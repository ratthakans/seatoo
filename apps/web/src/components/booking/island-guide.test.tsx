import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ISLAND_PARTNERS, islandGuide, type PartnerListing } from "@seatoo/domain/island-guide";
import { IslandGuideView, partnerWhatsAppUrl } from "./island-guide";

const partner: PartnerListing = {
  id: "p-test",
  kind: "diving",
  name: "Test Dive Shop",
  summary: { th: "ทริปดำน้ำตื้นครึ่งวัน", en: "Half-day snorkel trip" },
  area: { th: "หาดพัทยา", en: "Pattaya Beach" },
  priceFrom: 1200,
  whatsapp: "+66 81 234 5678",
};

const render = (partners: PartnerListing[], lang: "th" | "en" = "th") =>
  renderToStaticMarkup(<IslandGuideView sections={islandGuide(partners)} code="ST-7K2Q9" lang={lang} />);

describe("IslandGuideView (V-5)", () => {
  it("shows the 4 topics with journal links, in Thai and English", () => {
    const th = render([]);
    expect(th).toContain("ทำอะไรดีบนเกาะ");
    for (const kind of ["islands", "diving", "water", "food"]) expect(th).toContain(`data-testid="island-guide-${kind}"`);
    for (const s of islandGuide([])) {
      expect(th).toContain(s.title.th.replace("&", "&amp;"));
      for (const a of s.articles) expect(th).toContain(`href="/journal/${a.slug}"`);
    }
    const en = render([], "en");
    expect(en).toContain("What to do on Koh Lipe");
    expect(en).toContain("Snorkelling &amp; diving");
    expect(en).not.toContain("ทำอะไรดีบนเกาะ");
  });

  it("renders nothing partner-related while there are no partners", () => {
    expect(ISLAND_PARTNERS).toEqual([]);
    const html = render([]);
    expect(html).not.toContain("island-guide-partner");
    expect(html).not.toContain("wa.me");
    expect(html).not.toContain("WhatsApp");
    expect(html).not.toContain("฿");
  });

  it("renders a listed partner with area, price and a WhatsApp link carrying the booking code", () => {
    const html = render([partner], "en");
    expect(html.match(/data-testid="island-guide-partner"/g)).toHaveLength(1);
    expect(html).toContain("Test Dive Shop");
    expect(html).toContain("Pattaya Beach");
    expect(html).toContain("Half-day snorkel trip");
    expect(html).toMatch(/from.*1,200/);
    expect(html).toContain(partnerWhatsAppUrl(partner.whatsapp, "ST-7K2Q9", "en")!.replace(/&/g, "&amp;"));
    // Only under its own topic.
    const diving = html.split('data-testid="island-guide-diving"')[1].split('data-testid="island-guide-water"')[0];
    expect(diving).toContain("Test Dive Shop");
  });

  it("omits the price and the button when the partner has none", () => {
    const html = render([{ ...partner, priceFrom: undefined, whatsapp: undefined }], "en");
    expect(html).toContain("Test Dive Shop");
    expect(html).not.toContain("wa.me");
    expect(html).not.toMatch(/from.*฿/);
  });
});

describe("partnerWhatsAppUrl", () => {
  it("uses the digits of the number and prefills the booking code", () => {
    const url = partnerWhatsAppUrl("+66 81 234 5678", "ST-7K2Q9", "th")!;
    expect(url.startsWith("https://wa.me/66812345678?text=")).toBe(true);
    expect(decodeURIComponent(url.split("text=")[1])).toContain("ST-7K2Q9");
    expect(decodeURIComponent(partnerWhatsAppUrl("66812345678", "ST-1", "en")!.split("text=")[1])).toBe(
      "Hi, I'd like to book via SEATOO. Booking code ST-1",
    );
  });

  it("is null without a number", () => {
    expect(partnerWhatsAppUrl(undefined, "ST-1", "th")).toBeNull();
    expect(partnerWhatsAppUrl("  ", "ST-1", "th")).toBeNull();
  });
});
