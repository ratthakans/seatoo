"use client";

import { useMemo } from "react";
import { create } from "qrcode";
import { label } from "@seatoo/design-tokens";
import { useT } from "@/components/shared/providers";

/** Quiet zone around the code, in modules (the QR spec asks for 4). */
const QUIET = 4;

/**
 * SVG path of a QR for `data`: one `h1v1h-1z` square per dark module, offset by the quiet zone.
 * Pure so it can be tested; drawn as SVG so it is sharp at any size and needs no canvas.
 */
export function qrPath(data: string): { size: number; d: string } {
  const { modules } = create(data, { errorCorrectionLevel: "M" });
  const n = modules.size;
  let d = "";
  for (let row = 0; row < n; row++) {
    for (let col = 0; col < n; col++) {
      if (modules.get(row, col)) d += `M${col + QUIET} ${row + QUIET}h1v1h-1z`;
    }
  }
  return { size: n + QUIET * 2, d };
}

/** Accessible name of the ticket QR — the smoke test and screen readers find it by the booking code. */
export const qrLabel = (code: string) => `QR ticket ${code}`;

/**
 * D-1: QR of the booking code for the SEATOO Host to scan. The data is the booking code string exactly,
 * the same as the SEATOO App's QrImageView and what the backoffice BarcodeDetector scanner reads.
 */
export function TicketQr({ code }: { code: string }) {
  const { lang } = useT();
  const qr = useMemo(() => qrPath(code), [code]);
  return (
    <figure className="flex shrink-0 flex-col items-center gap-2">
      <svg
        role="img"
        aria-label={qrLabel(code)}
        viewBox={`0 0 ${qr.size} ${qr.size}`}
        shapeRendering="crispEdges"
        className="h-44 w-44 rounded-xl bg-white"
      >
        <title>{qrLabel(code)}</title>
        <rect width={qr.size} height={qr.size} fill="#fff" />
        <path d={qr.d} fill="#000" />
      </svg>
      <figcaption className="max-w-44 text-center text-xs leading-snug text-brand-100">{label("ticket.qr_caption", lang)}</figcaption>
    </figure>
  );
}
