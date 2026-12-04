import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { HOME_FAQS } from "./home-faq-data";
import { JsonLd } from "./json-ld";
import { faqLd, organizationLd, transferOfferLd } from "./structured-data";

const BASE = "https://example.test";

describe("<JsonLd> (V-11)", () => {
  it("renders one ld+json script whose body parses back to the data", () => {
    for (const data of [organizationLd(BASE, "th"), transferOfferLd(BASE, "en"), faqLd(HOME_FAQS, "th")]) {
      const html = renderToStaticMarkup(<JsonLd data={data} />);
      const m = html.match(/^<script type="application\/ld\+json">([\s\S]*)<\/script>$/);
      expect(m).not.toBeNull();
      expect(JSON.parse(m![1])).toEqual(data);
    }
  });
});
