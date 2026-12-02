import { BOAT_SLOTS, DISCOUNT_CODES, OPERATORS, PRICING, findExperience, findRental, findStay } from "./catalog";
import { Cart, PricingLine, TransferOption, TransferSchedule, TripPricing } from "./types";

export function toMin(t: string) {
  const [h, m] = t.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}
export function toTime(min: number) {
  const n = ((min % 1440) + 1440) % 1440;
  return `${String(Math.floor(n / 60)).padStart(2, "0")}:${String(n % 60).padStart(2, "0")}`;
}

export function nightsBetween(a: string, b: string) {
  const d = Math.round((new Date(b).getTime() - new Date(a).getTime()) / 86400000);
  return Number.isFinite(d) && d > 0 ? d : 1;
}

/** Calendar-date arithmetic on "YYYY-MM-DD", done in UTC so the host timezone can't shift the day. */
export function addDays(date: string, days: number) {
  const d = new Date(date + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Minutes from origin to Pak Bara pier */
function originLeadMinutes(from: string) {
  if (from === "hdy") return 25 + 105; // baggage + drive
  if (from === "hatyai-city") return 15 + 95;
  return 0;
}

export function scheduleFor(from: string, readyTime: string, boatTime: string): TransferSchedule {
  const ready = toMin(readyTime);
  const vanPickup = from === "pakbara" ? ready : ready + (from === "hdy" ? 25 : 15);
  const pierArrive = from === "pakbara" ? ready : ready + originLeadMinutes(from);
  const boat = toMin(boatTime);
  return {
    vanPickup: toTime(vanPickup),
    pierArrive: toTime(pierArrive),
    boatDepart: boatTime,
    pontoonArrive: toTime(boat + 90),
    beachArrive: toTime(boat + 110),
    bufferMin: boat - pierArrive,
  };
}

export function inventoryKey(date: string, time: string, operatorId: string) {
  return `${date}|${time}|${operatorId}`;
}

export function transferOptions(from: string, date: string, readyTime: string, inventory: Record<string, number>): TransferOption[] {
  return BOAT_SLOTS.map((slot) => {
    const operator = OPERATORS.find((o) => o.id === slot.operatorId)!;
    const schedule = scheduleFor(from, readyTime, slot.time);
    const booked = inventory[inventoryKey(date, slot.time, slot.operatorId)] ?? 0;
    const seatsLeft = Math.max(0, operator.capacity - booked);
    let status: TransferOption["status"] = "ok";
    if (schedule.bufferMin < 15) status = "unreachable";
    else if (schedule.bufferMin < 30) status = "tight";
    return {
      slotTime: slot.time,
      operator,
      schedule,
      seatsLeft,
      pricePerPerson: PRICING.boatPerPerson + (from === "pakbara" ? 0 : PRICING.vanJoinPerPerson),
      status,
    };
  }).map((opt, _i, all) => {
    const firstOk = all.find((o) => o.status !== "unreachable" && o.seatsLeft > 0);
    if (firstOk && opt === firstOk && opt.status === "ok") return { ...opt, status: "recommended" as const };
    return opt;
  });
}

export function priceCart(cart: Cart): TripPricing {
  const pax = Math.max(1, cart.search.pax);
  const nights = nightsBetween(cart.search.date, cart.search.returnDate);
  const lines: PricingLine[] = [];

  if (cart.transfer) {
    if (cart.search.from !== "pakbara") {
      if (cart.transfer.vanType === "hongmove-mpv") {
        lines.push({
          key: "van",
          label: { th: "Hong Move 100% EV MPV (ส่วนตัว 4–7 ท่าน) ไป-กลับ", en: "Hong Move 100% EV MPV (4–7 pax), round trip" },
          amount: PRICING.hongmoveMpv,
          cost: PRICING.hongmoveMpvCost,
        });
      } else if (cart.transfer.vanType === "hongmove-ev" || cart.transfer.vanType === "private") {
        lines.push({
          key: "van",
          label: { th: "Hong Move 100% EV Taxi (ส่วนตัว 1–3 ท่าน) ไป-กลับ", en: "Hong Move 100% EV Taxi (1–3 pax), round trip" },
          amount: PRICING.hongmoveEv,
          cost: PRICING.hongmoveEvCost,
        });
      } else {
        lines.push({
          key: "van",
          label: { th: `Hong Move × Seatoo Shared VIP ไป-กลับ × ${pax}`, en: `Hong Move × Seatoo Shared VIP, round trip × ${pax}` },
          amount: PRICING.vanJoinPerPerson * pax,
          cost: PRICING.vanJoinCostPerPerson * pax,
        });
      }
    }
    lines.push({
      key: "boat",
      label: { th: `สปีดโบ๊ท + เรือส่งหน้าหาด ไป-กลับ × ${pax}`, en: `Speedboat + beach longtail, round trip × ${pax}` },
      amount: PRICING.boatPerPerson * pax,
      cost: PRICING.boatCostPerPerson * pax,
    });

    // Pre-cleared Tarutao National Park + Pak Bara Pier pass-through fees (0% markup)
    const paxList = cart.passengers && cart.passengers.length > 0 ? cart.passengers.slice(0, pax) : [];
    const intlCount = paxList.filter((p) => p.nationality === "INTL").length;
    const thaiCount = Math.max(0, pax - intlCount);
    const parkTotal = thaiCount * PRICING.parkFeeThai + intlCount * PRICING.parkFeeIntl;
    const pierTotal = pax * PRICING.pierFeePerPerson;
    const govFees = parkTotal + pierTotal;
    lines.push({
      key: "fees",
      label: {
        th: `ค่าอุทยานฯ ตะรุเตา + ค่าเข้าท่าเรือ (${thaiCount > 0 ? `ไทย ${thaiCount}` : ""}${thaiCount > 0 && intlCount > 0 ? " / " : ""}${intlCount > 0 ? `ต่างชาติ ${intlCount}` : ""})`,
        en: `Tarutao Park & Pier fees (${thaiCount > 0 ? `${thaiCount} Thai` : ""}${thaiCount > 0 && intlCount > 0 ? " / " : ""}${intlCount > 0 ? `${intlCount} Intl` : ""})`,
      },
      amount: govFees,
      cost: govFees,
    });
  }

  if (cart.stay) {
    const stay = findStay(cart.stay.slug);
    if (stay) {
      const rooms = Math.ceil(pax / 2);
      lines.push({
        key: "stay",
        label: {
          th: `${stay.name} · ${rooms} ห้อง × ${nights} คืน`,
          en: `${stay.name} · ${rooms} room × ${nights} night${nights > 1 ? "s" : ""}`,
        },
        amount: stay.pricePerNight * rooms * nights,
        cost: stay.costPerNight * rooms * nights,
      });
    }
  }

  for (const ce of cart.experiences) {
    const exp = findExperience(ce.slug);
    if (!exp) continue;
    const units = exp.priceUnit === "person" ? pax : 1;
    lines.push({
      key: `exp:${exp.slug}`,
      label: { th: exp.title.th + (units > 1 ? ` × ${units}` : ""), en: exp.title.en + (units > 1 ? ` × ${units}` : "") },
      amount: exp.price * units,
      cost: exp.cost * units,
    });
  }

  for (const r of cart.rentals) {
    const item = findRental(r.id);
    if (!item || r.qty <= 0) continue;
    lines.push({
      key: `rent:${item.id}`,
      label: { th: `${item.name.th} × ${r.qty} · ${r.days} วัน`, en: `${item.name.en} × ${r.qty} · ${r.days} day${r.days > 1 ? "s" : ""}` },
      amount: item.pricePerDay * r.qty * r.days,
      cost: item.costPerDay * r.qty * r.days,
    });
  }

  if (cart.delayProtection && cart.transfer) {
    lines.push({
      key: "protect",
      label: { th: "ประกันเลื่อนรอบเรือ", en: "Flight delay protection" },
      amount: PRICING.delayProtection,
      cost: PRICING.delayProtectionCost,
    });
  }

  const subtotal = lines.reduce((s, l) => s + l.amount, 0);
  const cost = lines.reduce((s, l) => s + l.cost, 0);
  const stayAmount = lines.find((l) => l.key === "stay")?.amount ?? 0;
  const expAmount = lines.filter((l) => l.key.startsWith("exp:")).reduce((s, l) => s + l.amount, 0);

  return {
    lines,
    subtotal,
    discount: 0,
    total: subtotal,
    cost,
    grossProfit: subtotal - cost,
    resortCommission: cart.source?.type === "resort" ? Math.round((subtotal - stayAmount) * 0.08) : 0,
    affiliateCommission: cart.source?.type === "affiliate" ? Math.round(expAmount * 0.1) : 0,
  };
}

export function applyDiscount(pricing: TripPricing, code?: string): TripPricing {
  if (!code) return pricing;
  const rule = DISCOUNT_CODES[code.trim().toUpperCase()];
  if (!rule) return pricing;
  let discount = rule.type === "percent" ? Math.round((pricing.subtotal * rule.value) / 100) : rule.value;
  if (rule.cap) discount = Math.min(discount, rule.cap);
  discount = Math.min(discount, pricing.subtotal);
  return {
    ...pricing,
    discount,
    discountCode: code.trim().toUpperCase(),
    total: pricing.subtotal - discount,
    grossProfit: pricing.subtotal - discount - pricing.cost,
  };
}

export function isValidCardNumber(num: string) {
  const digits = num.replace(/\D/g, "");
  if (digits.length < 13 || digits.length > 19) return false;
  let sum = 0;
  let dbl = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let d = Number(digits[i]);
    if (dbl) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    dbl = !dbl;
  }
  return sum % 10 === 0;
}
