import { LText, Lang } from "./types";

export function thb(n: number) {
  const sign = n < 0 ? "−" : "";
  return `${sign}฿${Math.abs(Math.round(n)).toLocaleString("en-US")}`;
}

export function loc(text: LText | undefined, lang: Lang) {
  if (!text) return "";
  return lang === "en" ? text.en : text.th;
}

export function fmtDate(date: string, lang: Lang, opts: { weekday?: boolean; year?: boolean } = {}) {
  if (!date) return "";
  const d = new Date(date.length <= 10 ? date + "T00:00:00" : date);
  return d.toLocaleDateString(lang === "en" ? "en-GB" : "th-TH", {
    weekday: opts.weekday ? "short" : undefined,
    day: "numeric",
    month: "short",
    year: opts.year ? "numeric" : undefined,
  });
}

export function fmtDateTime(iso: string, lang: Lang) {
  const d = new Date(iso);
  return d.toLocaleString(lang === "en" ? "en-GB" : "th-TH", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Bangkok",
  });
}

export function relTime(iso: string, lang: Lang) {
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  const rtf = new Intl.RelativeTimeFormat(lang === "en" ? "en" : "th", { numeric: "auto" });
  if (Math.abs(diff) < 60) return rtf.format(-Math.round(diff), "second");
  if (Math.abs(diff) < 3600) return rtf.format(-Math.round(diff / 60), "minute");
  if (Math.abs(diff) < 86400) return rtf.format(-Math.round(diff / 3600), "hour");
  return rtf.format(-Math.round(diff / 86400), "day");
}

export function initials(name: string) {
  const parts = name.trim().split(/\s+/);
  return (parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "");
}

export function maskPhone(p: string) {
  const d = p.replace(/\D/g, "");
  if (d.length < 9) return p;
  return `${d.slice(0, 3)}-${d.slice(3, 6)}-${d.slice(6)}`;
}
