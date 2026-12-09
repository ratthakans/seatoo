import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { errorText as tokenErrorText } from "@seatoo/design-tokens";
import { ApiError, isLinkGone, sendQueuedSteps } from "./partner-links-api";
import { DriverLinkGone } from "./driver-magic-run";

type Step = { event: string; queuedAt: string };
const steps: Step[] = [
  { event: "at_gate_4", queuedAt: "2026-12-10T08:00:00.000Z" },
  { event: "picked_up", queuedAt: "2026-12-10T08:20:00.000Z" },
  { event: "arrived_pier", queuedAt: "2026-12-10T10:10:00.000Z" },
];

describe("isLinkGone (R-20)", () => {
  it("is true only for 410", () => {
    expect(isLinkGone(new ApiError("link_replaced", 410))).toBe(true);
    expect(isLinkGone(new ApiError("booking_cancelled", 410))).toBe(true);
    expect(isLinkGone(new ApiError("network_error", 0))).toBe(false);
    expect(isLinkGone(new ApiError("invalid_magic_token", 401))).toBe(false);
    expect(isLinkGone(new Error("x"))).toBe(false);
  });
});

describe("sendQueuedSteps", () => {
  it("sends all steps in order and empties the queue", async () => {
    const sent: string[] = [];
    const saved: number[] = [];
    const res = await sendQueuedSteps(
      steps,
      async (s) => void sent.push(s.event),
      (left) => saved.push(left.length),
    );
    expect(sent).toEqual(["at_gate_4", "picked_up", "arrived_pier"]);
    expect(saved).toEqual([2, 1, 0]);
    expect(res).toEqual({ left: [], gone: null });
  });

  it("keeps the rest when there is no signal", async () => {
    const send = vi.fn().mockResolvedValueOnce({}).mockRejectedValueOnce(new ApiError("network_error", 0));
    const res = await sendQueuedSteps(steps, send);
    expect(send).toHaveBeenCalledTimes(2);
    expect(res.gone).toBeNull();
    expect(res.left.map((s) => s.event)).toEqual(["picked_up", "arrived_pier"]);
  });

  it("drops every queued step on 410 and does not retry", async () => {
    const send = vi.fn().mockRejectedValue(new ApiError("link_replaced", 410));
    const saved: Step[][] = [];
    const res = await sendQueuedSteps(steps, send, (left) => saved.push(left));
    expect(send).toHaveBeenCalledTimes(1);
    expect(res).toEqual({ left: [], gone: "link_replaced" });
    expect(saved.at(-1)).toEqual([]);
  });

  it("drops a single refused step (not 410) and carries on", async () => {
    const send = vi.fn().mockRejectedValueOnce(new ApiError("invalid_dispatch_event", 400)).mockResolvedValue({});
    const res = await sendQueuedSteps(steps, send);
    expect(send).toHaveBeenCalledTimes(3);
    expect(res).toEqual({ left: [], gone: null });
  });
});

describe("DriverLinkGone", () => {
  it.each(["link_replaced", "booking_cancelled"])("shows %s token text in TH and EN with no step buttons", (code) => {
    const html = renderToStaticMarkup(<DriverLinkGone code={code} />);
    expect(html).toContain(tokenErrorText(code, "th"));
    expect(html).toContain(tokenErrorText(code, "en"));
    expect(html).not.toContain("<button");
    expect(html).not.toContain("Gate 4");
  });
});
