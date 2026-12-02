import { cookies } from "next/headers";
import { readDb } from "@seatoo/server/db";
import { Lang, User } from "@seatoo/domain/types";

export async function getUser(): Promise<User | null> {
  const store = await cookies();
  const sid = store.get("sid")?.value;
  if (!sid) return null;
  return readDb().users.find((u) => u.id === sid) ?? null;
}

export async function getLang(): Promise<Lang> {
  const store = await cookies();
  return store.get("lang")?.value === "en" ? "en" : "th";
}

export async function getT() {
  const lang = await getLang();
  return { lang, t: (th: string, en: string) => (lang === "en" ? en : th) };
}
