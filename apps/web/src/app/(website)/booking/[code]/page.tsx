import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { getBooking } from "@seatoo/server/bookings";
import { lookupBlocked, recordLookupMiss } from "@seatoo/server/guest-access";
import { SiteShell } from "@/components/shared/shell";
import { BookingTicket } from "@/components/booking/booking-ticket";

export const metadata: Metadata = {
  title: "Your booking",
  robots: { index: false },
};

/** Guest ticket / status. Stripe Checkout returns the guest here via /api/v1/payments/return (or straight here on cancel). */
export default async function BookingPage(props: { params: Promise<{ code: string }> }) {
  const { code: raw } = await props.params;
  let code: string;
  try {
    code = decodeURIComponent(raw).toUpperCase();
  } catch {
    notFound();
  }
  // W-7: unknown codes are a real 404. Same lookup as GET /api/v1/bookings/{code} (the code is the
  // guest's ticket, no sign-in needed); the ticket itself still loads and refreshes through the API.
  // R-18: unknown codes count toward the same per-IP limit as the API, so the page can't be used to guess codes
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  // A2: when the IP is blocked, render the ticket anyway (no "doesn't exist" for a real booking);
  // the ticket's own API call then answers rate_limited, or the full ticket for a guest with the key.
  if (!(await lookupBlocked(ip)) && !(await getBooking(code))) {
    await recordLookupMiss(ip);
    notFound();
  }
  return (
    <SiteShell>
      <div className="min-h-[calc(100vh-4rem)] bg-linen">
        <div className="mx-auto max-w-2xl px-4 py-6 sm:px-6 sm:py-8">
          <BookingTicket code={code} />
        </div>
      </div>
    </SiteShell>
  );
}
