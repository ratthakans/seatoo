"use client";

import { useMemo } from "react";
import { create } from "qrcode";

const QUIET = 4;

function buildQrSvgPath(data: string): { size: number; d: string } {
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

/** Pure SVG QR code (sharp at any size, works 100% offline with zero network calls). */
export function QrSvg({ value, label, className = "h-40 w-40" }: { value: string; label?: string; className?: string }) {
  const qr = useMemo(() => buildQrSvgPath(value), [value]);
  return (
    <svg
      role="img"
      aria-label={label ?? `QR ${value}`}
      viewBox={`0 0 ${qr.size} ${qr.size}`}
      shapeRendering="crispEdges"
      className={`rounded-xl bg-white ${className}`}
    >
      <title>{label ?? `QR ${value}`}</title>
      <rect width={qr.size} height={qr.size} fill="#ffffff" />
      <path d={qr.d} fill="#072a3e" />
    </svg>
  );
}
