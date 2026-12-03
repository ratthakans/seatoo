import { describe, expect, it } from "vitest";
import type { ConciergeBooking } from "@seatoo/domain/concierge";
import { bookingConfirmedEmail } from "./emails";

const booking = {
  code: "ST-ABC123",
  contact: { name: 'Ann <script>"', phone: "0812345678" },
  date: "2026-12-14",
  returnDate: "2026-12-17",
  flight: { code: "FD3102", scheduledArrival: "08:05" },
  boat: "13:30",
  quote: { pax: 2, total: 6800, parkFeeDueOnSite: 400 },
} as unknown as ConciergeBooking;

describe("booking confirmation email", () => {
  it("has the code, trip, amount and a link to the ticket, in Thai and English", () => {
    const { subject, html } = bookingConfirmedEmail(booking, "https://seatoo.co/");
    expect(subject).toContain("ST-ABC123");
    expect(html).toContain("https://seatoo.co/booking/ST-ABC123");
    expect(html).toContain("FD3102");
    expect(html).toContain("฿6,800");
    expect(html).toContain("฿400");
    expect(html).toContain("ยืนยันการจองแล้ว");
    expect(html).toContain("Your booking is confirmed");
    expect(html).toContain("choose on your ticket"); // no return boat yet
  });

  it("escapes what the guest typed", () => {
    const { html } = bookingConfirmedEmail(booking, "https://seatoo.co");
    expect(html).not.toContain("<script>");
    expect(html).toContain("Ann &lt;script&gt;&quot;");
  });
});
