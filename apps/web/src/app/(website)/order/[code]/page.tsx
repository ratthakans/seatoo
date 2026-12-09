import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getOrder, redactOrderForGuest } from "@seatoo/server/orders";
import { today } from "@seatoo/server/db";
import { getT } from "@/lib/session";
import { SiteShell } from "@/components/shared/shell";
import { OrderWalletClient } from "@/components/booking/order-wallet-client";

export const dynamic = "force-dynamic";

/** R-6: a trip wallet is private — never indexed, and no title echo for codes that don't exist. */
export async function generateMetadata(props: { params: Promise<{ code: string }> }): Promise<Metadata> {
  const { code } = await props.params;
  const found = await getOrder(code);
  return {
    title: found ? `Trip Wallet ${code.toUpperCase()}` : { absolute: "SEATOO" },
    robots: { index: false, follow: false },
  };
}

export default async function OrderWalletPage(props: { params: Promise<{ code: string }> }) {
  const { code } = await props.params;
  const raw = await getOrder(code);
  // R-6: unknown codes get a plain 404 (no "order not found" page that confirms which codes exist).
  if (!raw) notFound();
  const { lang } = await getT();
  // The server masks ID numbers before anything reaches the browser.
  const order = redactOrderForGuest(raw);
  return (
    <SiteShell>
      <OrderWalletClient initialOrder={order} orderCode={code.toUpperCase()} lang={lang} todayIso={today()} />
    </SiteShell>
  );
}
