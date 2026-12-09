import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { today } from "@seatoo/server/db";
import { directBookingHref, parsePrefill } from "@/components/booking/resort-links";

/**
 * R-10: `/r/[resort]` used to present the resort as a SEATOO partner ("For guests of …", activities at …).
 * No resort has a signed partnership yet, so every resort link goes to the direct booking page `/book`,
 * keeping the flight, date and travellers it was opened with. When the PM adds a `signed` flag to the
 * resort data, signed resorts can get their own page back here.
 */
export const metadata: Metadata = { robots: { index: false } };

export default async function ResortGuestPage(props: {
  params: Promise<{ resort: string }>;
  searchParams: Promise<{ flight?: string | string[]; date?: string | string[]; pax?: string | string[] }>;
}) {
  await props.params;
  const sp = await props.searchParams;
  const prefill = parsePrefill(sp, today());
  // Only carry `pax` when the link had one, so `/r/x` lands on a clean `/book`.
  redirect(directBookingHref({ flight: prefill.flight, date: prefill.date, pax: sp.pax == null ? undefined : prefill.pax }));
}
