"use client";

import { label } from "@seatoo/design-tokens";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2 } from "lucide-react";
import { useT } from "@/components/shared/providers";
import { Button, Card, Field, Input } from "@/components/shared/ui";
import { ApiError, conciergeApi, errorText, type EligibilityList, type FlightAvailability } from "./concierge-api";
import { addDays } from "@seatoo/domain/clock";
import { canBookFlight } from "./availability";
import { EligibilityResult } from "./flight-check";
import { BoatFlightPicker, ReturnFlightSuggestions } from "./flight-suggestions";
import { directBookingHref } from "./resort-links";

/** K-2: is my flight eligible for the guarantee, and are there seats on that date? */
export function FlightChecker({ defaultDate }: { defaultDate: string }) {
  const { t, lang } = useT();
  const [list, setList] = useState<EligibilityList | null>(null);
  const [flight, setFlight] = useState("");
  const [date, setDate] = useState(defaultDate);
  const [avail, setAvail] = useState<FlightAvailability | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();
  const formRef = useRef<HTMLDivElement>(null);

  // V-12: flights that make the boat + seats left, for the chosen date.
  useEffect(() => {
    if (!date) return;
    let cancelled = false;
    conciergeApi
      .eligibleFlights(date)
      .then((r) => !cancelled && setList(r))
      .catch(() => !cancelled && setList(null));
    return () => {
      cancelled = true;
    };
  }, [date]);

  const pickFlight = (code: string) => {
    setFlight(code);
    window.setTimeout(() => formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
  };

  useEffect(() => {
    const code = flight.replace(/\s+/g, "").toUpperCase();
    setAvail(null);
    setError("");
    if (code.length < 3 || !date) return;
    let cancelled = false;
    const id = window.setTimeout(async () => {
      setLoading(true);
      try {
        const r = await conciergeApi.availability(code, date);
        if (!cancelled) setAvail(r);
      } catch (e) {
        if (!cancelled) setError(e instanceof ApiError ? e.code : "server_error");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 400);
    return () => {
      cancelled = true;
      window.clearTimeout(id);
    };
  }, [flight, date]);

  const bookable = canBookFlight(avail);

  return (
    <div className="space-y-6">
      <div ref={formRef} className="scroll-mt-20">
        <Card className="space-y-4 p-5 sm:p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t("เลขเที่ยวบินที่ลงหาดใหญ่", "Flight number into Hat Yai")}>
              <Input
                value={flight}
                onChange={(e) => setFlight(e.target.value.toUpperCase().slice(0, 8))}
                placeholder="FD3102"
                autoComplete="off"
              />
            </Field>
            <Field label={t("วันที่", "Date")}>
              <Input type="date" min={defaultDate} value={date} onChange={(e) => setDate(e.target.value)} />
            </Field>
          </div>
          {loading && (
            <p className="flex items-center gap-2 text-sm text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin" /> {t("กำลังตรวจสอบ…", "Checking…")}
            </p>
          )}
          {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{errorText(error, lang)}</p>}
          {avail && <EligibilityResult result={avail} list={list} onPickLaterDate={() => setDate(addDays(date, 1))} />}
          {bookable && (
            // R-10: straight to /book with the flight and date — no partner-resort picker (no resort is signed yet).
            <Button
              variant="accent"
              size="lg"
              block
              data-testid="planner-book"
              onClick={() => router.push(directBookingHref({ flight: avail.eligibility.flightCode, date }))}
            >
              {label("action.book_now", lang)}
              <ArrowRight className="h-4 w-4" />
            </Button>
          )}
        </Card>
      </div>

      {list && (
        <div className="space-y-6">
          <div className="space-y-2">
            <BoatFlightPicker list={list} date={list.date} selected={flight} onPick={pickFlight} />
            <p className="text-xs text-slate-500">
              {t(
                `ต้องลงจอดตามตารางไม่เกิน ${list.flights.find((f) => f.eligibility.latestCutoff)?.eligibility.latestCutoff ?? ""} เพื่อทันเรือรอบสุดท้ายที่เรารับประกัน (${list.config.lastGuaranteedBoat})`,
                `Must be scheduled to land by ${list.flights.find((f) => f.eligibility.latestCutoff)?.eligibility.latestCutoff ?? ""} to make the last boat we guarantee (${list.config.lastGuaranteedBoat}).`,
              )}
            </p>
          </div>
          <ReturnFlightSuggestions flights={list.returnFlights} />
        </div>
      )}
    </div>
  );
}
