import type { Metadata } from "next";
import { SiteShell } from "@/components/shared/shell";
import { BookingTicket } from "@/components/booking/booking-ticket";

export const metadata: Metadata = {
  title: "Your SEATOO booking",
  robots: { index: false },
};

/** Guest ticket / status. Omise's 3-D Secure return lands here via /api/v1/payments/return. */
export default async function BookingPage(props: { params: Promise<{ code: string }> }) {
  const { code } = await props.params;
  return (
    <SiteShell>
      <div className="mx-auto max-w-2xl px-4 py-6 sm:px-6 sm:py-8">
        <BookingTicket code={decodeURIComponent(code).toUpperCase()} />
      </div>
    </SiteShell>
  );
}
