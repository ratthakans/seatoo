import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans_Thai, Instrument_Serif, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/shared/providers";
import { getLang } from "@/lib/session";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-jakarta",
  display: "swap",
});
const serif = Instrument_Serif({
  subsets: ["latin"],
  weight: ["400"],
  style: ["normal", "italic"],
  variable: "--font-serif",
  display: "swap",
});
const thai = IBM_Plex_Sans_Thai({
  subsets: ["thai", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-thai",
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "SEATOO — Hat Yai airport to Koh Lipe, door to beach", template: "%s · SEATOO" },
  description:
    "Hat Yai (HDY) airport → Pak Bara → Koh Lipe in one booking: van, speedboat and beach longtail, a SEATOO Host at every hand-off, and the Seamless Arrival Guarantee. 3,400 THB per person, round trip.",
};

export const viewport: Viewport = {
  themeColor: "#0A2E5C",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const lang = await getLang();
  return (
    <html lang={lang} className={`${jakarta.variable} ${serif.variable} ${thai.variable}`}>
      <body className="min-h-screen bg-white text-slate-900">
        <Providers initialLang={lang}>{children}</Providers>
      </body>
    </html>
  );
}
