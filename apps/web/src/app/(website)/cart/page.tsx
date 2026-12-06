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
      "รวมตั๋วรถ–เรือ ที่พักริมทะเล และทริปดำน้ำไว้ในบิลเดียว พร้อมหักซ้ำค่าอุทยาน 5 วัน และส่วนลด Bundle อัตโนมัติ",
      "Combine transfers, island stays & diving trips in one checkout with Smart Park-Fee Deduplication and automatic Bundle Savings.",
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
