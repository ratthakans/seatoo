/**
 * Guest & resort messaging (C-8).
 *  - Guests: WhatsApp Cloud API (Meta) — template messages for the 3 moments.
 *  - Resort front desk: LINE Messaging API push (Thai staff use LINE).
 * Both no-op (sent: false, provider: "unconfigured") until env vars are set.
 *
 * WhatsApp templates must be created and approved in Meta Business Manager with
 * the names and body parameter order below before going live.
 */

export type SendResult = { sent: boolean; provider: string; error?: string };

export const WHATSAPP_TEMPLATES = {
  /** {{1}} name, {{2}} booking code, {{3}} flight, {{4}} boat time */
  booking_confirmed: "seatoo_booking_confirmed",
  /** {{1}} name, {{2}} flight, {{3}} delay minutes, {{4}} new plan */
  flight_delay_rebooked: "seatoo_flight_delay_rebooked",
  /** {{1}} name, {{2}} where to find the Host */
  pier_welcome: "seatoo_pier_welcome",
  /** {{1}} name, {{2}} return date, {{3}} boat time — sent the day before (P-18) */
  return_pickup_24h: "seatoo_return_pickup_24h",
  /** {{1}} name, {{2}} return date, {{3}} link to pick the boat — sent the day before when none is chosen (P-18) */
  return_boat_choose: "seatoo_return_boat_choose",
} as const;

export type WhatsAppTemplate = keyof typeof WHATSAPP_TEMPLATES;

/** E.164 without "+", Thai local numbers converted (0812345678 → 66812345678). */
export function toWhatsAppNumber(phone: string) {
  const d = phone.replace(/\D/g, "");
  if (d.startsWith("0") && d.length === 10) return `66${d.slice(1)}`;
  return d;
}

export async function sendWhatsAppTemplate(
  to: string,
  template: WhatsAppTemplate,
  params: string[],
  lang: "en" | "th" = "en",
): Promise<SendResult> {
  const token = process.env.WHATSAPP_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  if (!token || !phoneNumberId) return { sent: false, provider: "unconfigured" };
  try {
    const res = await fetch(`https://graph.facebook.com/v21.0/${phoneNumberId}/messages`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: toWhatsAppNumber(to),
        type: "template",
        template: {
          name: WHATSAPP_TEMPLATES[template],
          language: { code: lang === "th" ? "th" : "en" },
          components: [{ type: "body", parameters: params.map((text) => ({ type: "text", text })) }],
        },
      }),
    });
    return res.ok ? { sent: true, provider: "whatsapp" } : { sent: false, provider: "whatsapp", error: `http_${res.status}` };
  } catch {
    return { sent: false, provider: "whatsapp", error: "network" };
  }
}

export async function pushLine(to: string | undefined, text: string): Promise<SendResult> {
  const token = process.env.LINE_CHANNEL_ACCESS_TOKEN;
  if (!token || !to) return { sent: false, provider: "unconfigured" };
  try {
    const res = await fetch("https://api.line.me/v2/bot/message/push", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ to, messages: [{ type: "text", text: text.slice(0, 5000) }] }),
    });
    return res.ok ? { sent: true, provider: "line" } : { sent: false, provider: "line", error: `http_${res.status}` };
  } catch {
    return { sent: false, provider: "line", error: "network" };
  }
}

/** "[SEATOO Sync] แขกคุณ Alex (2 ท่าน) จะเทียบท่าหาดพัทยาในอีก 15 นาที (12:45 น.)" */
export function arrivalSyncText(guestName: string, pax: number, etaHHMM: string, minutes = 15) {
  return `[SEATOO Sync] แขกคุณ ${guestName} (${pax} ท่าน) กำลังจะเทียบท่าหาดพัทยาในอีก ${minutes} นาที (${etaHHMM} น.) — เตรียม Welcome Drink และรถรับหน้าหาดได้เลยครับ`;
}
