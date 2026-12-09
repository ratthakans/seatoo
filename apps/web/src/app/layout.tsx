import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { Providers } from "@/components/shared/providers";
import { getLang, getUser } from "@/lib/session";

// D-5: the brand fonts live in the repo (OFL, from github.com/google/fonts) — the same files the Flutter
// apps bundle (packages/design-tokens/dart/fonts). No network at build time.
const jakarta = localFont({
  src: "./fonts/PlusJakartaSans-Variable.woff2",
  weight: "200 800",
  variable: "--font-jakarta",
  display: "swap",
});
const serif = localFont({
  src: [
    { path: "./fonts/InstrumentSerif-Regular.woff2", weight: "400", style: "normal" },
    { path: "./fonts/InstrumentSerif-Italic.woff2", weight: "400", style: "italic" },
  ],
  variable: "--font-serif",
  display: "swap",
});
const thai = localFont({
  src: [
    { path: "./fonts/IBMPlexSansThai-Regular.woff2", weight: "400" },
    { path: "./fonts/IBMPlexSansThai-Medium.woff2", weight: "500" },
    { path: "./fonts/IBMPlexSansThai-SemiBold.woff2", weight: "600" },
    { path: "./fonts/IBMPlexSansThai-Bold.woff2", weight: "700" },
  ],
  variable: "--font-thai",
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "SEATOO — Hat Yai airport to Koh Lipe, door to beach", template: "%s · SEATOO" },
  description:
    "Hat Yai (HDY) airport → Pak Bara → Koh Lipe in one booking: van from HDY Gate 4, speedboat from Pak Bara and the beach longtail, with the Seamless Arrival Guarantee on eligible flights. 3,400 THB per person, round trip.",
};

export const viewport: Viewport = {
  themeColor: "#072a3e", // navy token
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [lang, user] = await Promise.all([getLang(), getUser()]);
  return (
    <html lang={lang} className={`${jakarta.variable} ${serif.variable} ${thai.variable}`}>
      <body className="min-h-screen bg-white text-slate-900">
        <Providers initialLang={lang} initialUser={user}>
          {children}
        </Providers>
      </body>
    </html>
  );
}
