import type { Metadata } from "next";
import { addDays } from "@seatoo/domain/clock";
import { today } from "@seatoo/server/db";
import { getT } from "@/lib/session";
import { SiteShell } from "@/components/shared/shell";
import { TripCartClient } from "@/components/booking/trip-cart-client";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return {
    title: t("ตะกร้าทริป & ชำระเงินครั้งเดียว", "Unified Trip Cart & Checkout"),
    description: t(
      "ตะกร้าสำหรับที่พักและทริปทะเล · รถ+เรือ HDY → ปากบารา → เกาะหลีเป๊ะ จองที่หน้าจอง",
      "Trip Cart for stays and sea trips · book the HDY → Pak Bara → Koh Lipe transfer on the booking page.",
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
