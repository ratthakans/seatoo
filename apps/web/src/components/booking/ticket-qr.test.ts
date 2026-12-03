import { create } from "qrcode";
import { describe, expect, it } from "vitest";
import { qrLabel, qrPath } from "./ticket-qr";

describe("ticket QR (D-1)", () => {
  it("encodes the booking code string exactly, nothing else", () => {
    const qr = create("ST-7K2Q9", { errorCorrectionLevel: "M" });
    expect(qr.segments.map((s) => String((s as unknown as { data: unknown }).data)).join("")).toBe("ST-7K2Q9");
  });

  it("draws the modules inside a 4-module quiet zone", () => {
    const { modules } = create("ST-7K2Q9", { errorCorrectionLevel: "M" });
    const { size, d } = qrPath("ST-7K2Q9");
    expect(size).toBe(modules.size + 8);
    // Top-left finder pattern starts right after the quiet zone.
    expect(d.startsWith("M4 4h1v1h-1z")).toBe(true);
    expect(d).not.toMatch(/M[0-3] /);
    const dark = d.split("M").length - 1;
    expect(dark).toBe(Array.from(modules.data).filter(Boolean).length);
  });

  it("is labelled with the booking code", () => {
    expect(qrLabel("ST-7K2Q9")).toBe("QR ticket ST-7K2Q9");
  });
});
