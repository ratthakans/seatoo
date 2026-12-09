import type { Metadata } from "next";
import { getOrder, redactOrderForGuest } from "@seatoo/server/orders";
import { today } from "@seatoo/server/db";
import { getT } from "@/lib/session";
import { SiteShell } from "@/components/shared/shell";
import { OrderWalletClient } from "@/components/booking/order-wallet-client";

export const dynamic = "force-dynamic";

export async function generateMetadata(props: { params: Promise<{ code: string }> }): Promise<Metadata> {
  const { code } = await props.params;
  return {
    title: `Trip Wallet ${code.toUpperCase()}`,
  };
}

export default async function OrderWalletPage(props: { params: Promise<{ code: string }> }) {
  const { code } = await props.params;
  const { lang } = await getT();
  const raw = await getOrder(code);
  const order = raw ? redactOrderForGuest(raw) : null;
  return (
    <SiteShell>
      <OrderWalletClient initialOrder={order} orderCode={code.toUpperCase()} lang={lang} todayIso={today()} />
    </SiteShell>
  );
}
