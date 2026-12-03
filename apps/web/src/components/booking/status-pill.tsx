"use client";

import { label } from "@seatoo/design-tokens";
import type { PublicBooking } from "@seatoo/domain/concierge";
import { useT } from "@/components/shared/providers";
import { bookingStatusKey, bookingStatusTone } from "@/components/account/trips";

/** Booking status pill: words and colour from @seatoo/design-tokens (same as the apps and Backoffice). */
export function BookingStatusPill({ booking, className }: { booking: Pick<PublicBooking, "status" | "cancelReason">; className?: string }) {
  const { lang } = useT();
  const color = bookingStatusTone(booking);
  return (
    <span
      data-status={booking.status}
      data-reason={booking.cancelReason}
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-semibold tracking-tight ${className ?? ""}`}
      style={{
        color,
        backgroundColor: `color-mix(in srgb, ${color} 12%, white)`,
        boxShadow: `inset 0 0 0 1px color-mix(in srgb, ${color} 30%, white)`,
      }}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {label(bookingStatusKey(booking), lang)}
    </span>
  );
}
