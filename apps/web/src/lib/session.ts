import { cookies } from "next/headers";
import { SESSION_COOKIE, userFromToken } from "@seatoo/server/auth";
import { Lang, User } from "@seatoo/domain/types";

/** Logged-in user for server components and legacy routes (cookie = opaque session token). */
export async function getUser(): Promise<User | null> {
  const store = await cookies();
  return await userFromToken(store.get(SESSION_COOKIE)?.value);
}

export async function getLang(): Promise<Lang> {
  const store = await cookies();
  return store.get("lang")?.value === "en" ? "en" : "th";
}

export async function getT() {
  const lang = await getLang();
  return { lang, t: (th: string, en: string) => (lang === "en" ? en : th) };
}
