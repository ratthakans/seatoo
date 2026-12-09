/**
 * Booking confirmation email (Thai + English in one message — we don't know the guest's language).
 * Sent once, when a booking becomes confirmed. Every value from the booking is HTML-escaped.
 */
import { guestBookingLink } from "./guest-access";
import type { ConciergeBooking } from "@seatoo/domain/concierge";

const esc = (s: string | number) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const baht = (n: number) => `฿${n.toLocaleString("en-US")}`;

function thaiDate(ymd: string) {
  return new Date(`${ymd}T00:00:00Z`).toLocaleDateString("th-TH", { timeZone: "UTC", day: "numeric", month: "short", year: "numeric" });
}

function enDate(ymd: string) {
  return new Date(`${ymd}T00:00:00Z`).toLocaleDateString("en-GB", { timeZone: "UTC", day: "numeric", month: "short", year: "numeric" });
}

export function bookingConfirmedEmail(b: ConciergeBooking, appUrl: string) {
  const link = guestBookingLink(appUrl, b.code);
  const row = (th: string, en: string, v: string) =>
    `<tr><td style="padding:6px 0;color:#5b6b7a">${th} · ${en}</td><td style="padding:6px 0;text-align:right;font-weight:600">${v}</td></tr>`;
  const returnBoat = b.returnBoat ? esc(b.returnBoat) : "เลือกในหน้าตั๋ว · choose on your ticket";

  const subject = `SEATOO ${b.code} — ยืนยันการจองแล้ว · Booking confirmed`;
  const html = `<!doctype html><html><body style="margin:0;background:#f4f6f8;font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif;color:#0b2239">
<div style="max-width:560px;margin:0 auto;padding:24px">
<div style="background:#0b2239;color:#fff;border-radius:16px 16px 0 0;padding:24px">
<div style="font-size:13px;opacity:.75">SEATOO · HDY → Pak Bara → Koh Lipe</div>
<div style="font-size:28px;font-weight:700;margin-top:6px">${esc(b.code)}</div>
<div style="margin-top:4px">ยืนยันการจองแล้ว · Your booking is confirmed</div>
</div>
<div style="background:#fff;border-radius:0 0 16px 16px;padding:24px">
<p style="margin:0 0 16px">สวัสดีคุณ ${esc(b.contact.name)} · Hi ${esc(b.contact.name)},</p>
<table style="width:100%;border-collapse:collapse;font-size:14px">
${row("วันเดินทางไป", "Outbound", `${thaiDate(b.date)} · ${enDate(b.date)}`)}
${row("เที่ยวบิน", "Flight", esc(b.flight.code))}
${row("เรือ", "Boat", esc(b.boat))}
${row("วันกลับ", "Return", `${thaiDate(b.returnDate)} · ${enDate(b.returnDate)}`)}
${row("เรือขากลับ", "Return boat", returnBoat)}
${row("ผู้โดยสาร", "Passengers", esc(b.quote.pax))}
${row("ชำระแล้ว", "Paid", baht(b.quote.total))}
</table>
<a href="${esc(link)}" style="display:block;margin:20px 0;padding:14px;border-radius:12px;background:#0ea5a4;color:#fff;text-align:center;text-decoration:none;font-weight:600">ดูตั๋ว + QR · View ticket &amp; QR</a>
<p style="font-size:14px;margin:0 0 8px"><b>เมื่อลงเครื่อง</b> ไปที่รถตู้ SEATOO ที่ Gate 4 ทีม SEATOO ส่งชื่อคนขับและทะเบียนรถทาง WhatsApp · ที่ท่าเรือปากบารา SEATOO Host รอที่ Counter B แสดง QR ในหน้าตั๋ว<br>
<b>When you land</b>, go to the SEATOO van at Gate 4 — we send the driver's name and plate on WhatsApp. At Pak Bara pier our SEATOO Host meets you at Counter B. Show the QR on your ticket.</p>
<p style="font-size:14px;margin:0 0 8px">ค่าอุทยานจ่ายหน้างาน ${baht(b.quote.parkFeeDueOnSite)} (ไม่รวมในราคา)<br>
National park fee paid on site: ${baht(b.quote.parkFeeDueOnSite)} (not included).</p>
<p style="font-size:14px;margin:0">ไฟลท์ดีเลย์ไม่ต้องกังวล เราติดตามให้ และดูแลตาม Arrival Guarantee<br>
Flight delayed? We track it and look after you under the Arrival Guarantee.</p>
</div>
<p style="font-size:12px;color:#5b6b7a;text-align:center;margin-top:16px">SEATOO · ${esc(link)}</p>
</div></body></html>`;
  return { subject, html };
}
