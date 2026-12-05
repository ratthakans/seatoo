import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getBooking } from "@seatoo/server/bookings";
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
  if (!(await getBooking(code))) notFound();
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
