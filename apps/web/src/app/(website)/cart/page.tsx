import type { Metadata } from "next";
import { addDays } from "@seatoo/domain/clock";
import { today } from "@seatoo/server/db";
import { getT } from "@/lib/session";
import { SiteShell } from "@/components/shared/shell";
import { TripCartClient } from "@/components/website/trip-cart-client";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return {
    title: t("ตะกร้าทริป & ชำระเงินครั้งเดียว", "Unified Trip Cart & Checkout"),
    description: t(
      "ชำระเงินรถ–เรือ HDY → ปากบารา → เกาะหลีเป๊ะ ไป–กลับ ครั้งเดียว พร้อม QR Wallet ใช้งานออฟไลน์",
      "Pay once for the HDY → Pak Bara → Koh Lipe round trip and get an offline QR wallet.",
    ),
  };
}

export default async function CartPage() {
  const { lang } = await getT();
  const defaultDate = addDays(today(), 1);
  return (
    <SiteShell>
      <TripCartClient lang={lang} defaultDate={defaultDate} />
    </SiteShell>
  );
}
