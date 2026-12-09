"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";
import { formatMoney, isCurrencyCode, type CurrencyCode } from "@seatoo/domain/currency";
import { LText, Lang, User } from "@seatoo/domain/types";
import { CartProvider } from "./cart-provider";

/* ---------------- Multi-Currency (v10.1 Phase 4) ---------------- */
interface CurrencyCtx {
  currency: CurrencyCode;
  setCurrency: (c: CurrencyCode) => void;
  money: (amountThb: number) => string;
}
const CurrencyContext = createContext<CurrencyCtx>({
  currency: "THB",
  setCurrency: () => {},
  money: (n) => formatMoney(n, "THB"),
});
export function useCurrency() {
  return useContext(CurrencyContext);
}

/* ---------------- Language ---------------- */
interface LangCtx {
  lang: Lang;
  t: (th: string, en: string) => string;
  l: (text: LText | undefined) => string;
  setLang: (lang: Lang) => void;
}
const LangContext = createContext<LangCtx | null>(null);

export function useT() {
  const ctx = useContext(LangContext);
  if (!ctx) throw new Error("useT outside provider");
  return ctx;
}

/* ---------------- Toast ---------------- */
type ToastKind = "success" | "error" | "info";
interface ToastItem {
  id: number;
  kind: ToastKind;
  title: string;
  body?: string;
}
const ToastContext = createContext<(kind: ToastKind, title: string, body?: string) => void>(() => {});
export function useToast() {
  return useContext(ToastContext);
}

/* ---------------- Sign in ----------------
 * Sign-in lives on the website's /login page (S-3). `openAuth(next)` navigates there;
 * the old modal state is kept only so existing call sites keep compiling. */
const AuthContext = createContext<{ open: boolean; openAuth: (next?: string) => void; closeAuth: () => void; next?: string }>({
  open: false,
  openAuth: () => {},
  closeAuth: () => {},
});
export function useAuthModal() {
  return useContext(AuthContext);
}

const SessionUserContext = createContext<{ user: User | null; setUser: (u: User | null) => void }>({
  user: null,
  setUser: () => {},
});
export function useSessionUser() {
  return useContext(SessionUserContext);
}

/** `?lang=en` / `?lang=th` → that language; anything else → null (keep the cookie's). */
export function langFromSearch(search: string): Lang | null {
  const v = new URLSearchParams(search).get("lang");
  return v === "en" || v === "th" ? v : null;
}

export function Providers({
  children,
  initialLang,
  initialUser = null,
}: {
  children: React.ReactNode;
  initialLang: Lang;
  initialUser?: User | null;
}) {
  const router = useRouter();
  const [lang, setLangState] = useState<Lang>(initialLang);
  const [currency, setCurrencyState] = useState<CurrencyCode>("THB");
  const [user, setUser] = useState<User | null>(initialUser);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [authOpen, setAuthOpen] = useState(false);
  const [authNext, setAuthNext] = useState<string | undefined>();

  useEffect(() => {
    setUser(initialUser);
  }, [initialUser]);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("seatoo_currency_v1");
      if (isCurrencyCode(saved)) setCurrencyState(saved);
    } catch {
      /* ignore */
    }
  }, []);

  const setCurrency = useCallback((next: CurrencyCode) => {
    setCurrencyState(next);
    try {
      window.localStorage.setItem("seatoo_currency_v1", next);
    } catch {
      /* ignore */
    }
  }, []);

  const currencyValue = useMemo<CurrencyCtx>(
    () => ({
      currency,
      setCurrency,
      money: (amountThb: number) => formatMoney(amountThb, currency),
    }),
    [currency, setCurrency],
  );

  const setLang = useCallback(
    (next: Lang) => {
      document.cookie = `lang=${next}; path=/; max-age=31536000`;
      setLangState(next);
      router.refresh();
    },
    [router],
  );

  // W-1: `?lang=en|th` in the address sets the language (and the cookie) once per page load, so a
  // shared English link opens in English. Applied once: a later switch in the header is not undone.
  const urlLangApplied = useRef(false);
  useEffect(() => {
    if (urlLangApplied.current) return;
    urlLangApplied.current = true;
    const wanted = langFromSearch(window.location.search);
    if (!wanted) return;
    if (wanted !== initialLang) setLang(wanted);
    else document.cookie = `lang=${wanted}; path=/; max-age=31536000`;
  }, [initialLang, setLang]);

  const langValue = useMemo<LangCtx>(
    () => ({
      lang,
      t: (th, en) => (lang === "en" ? en : th),
      l: (text) => (text ? (lang === "en" ? text.en : text.th) : ""),
      setLang,
    }),
    [lang, setLang],
  );

  const pushToast = useCallback((kind: ToastKind, title: string, body?: string) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, kind, title, body }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4200);
  }, []);

  return (
    <LangContext.Provider value={langValue}>
      <CurrencyContext.Provider value={currencyValue}>
        <SessionUserContext.Provider value={{ user, setUser }}>
          <ToastContext.Provider value={pushToast}>
            <AuthContext.Provider
              value={{
                open: authOpen,
                next: authNext,
                openAuth: (n) => {
                  const here = typeof window !== "undefined" ? window.location.pathname + window.location.search : "/";
                  setAuthNext(n);
                  setAuthOpen(false);
                  router.push(`/login?next=${encodeURIComponent(n || here)}`);
                },
                closeAuth: () => setAuthOpen(false),
              }}
            >
              <CartProvider>{children}</CartProvider>
              <div className="pointer-events-none fixed inset-x-0 bottom-20 z-[100] flex flex-col items-center gap-2 px-3 sm:bottom-6 sm:items-start sm:pl-5">
                {toasts.map((t) => (
                  <div
                    key={t.id}
                    className="pointer-events-auto flex w-full max-w-sm animate-toast items-start gap-3 rounded-xl border border-stone-hairline bg-white p-3.5 shadow-pop"
                  >
                    {t.kind === "success" ? (
                      <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                    ) : t.kind === "error" ? (
                      <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
                    ) : (
                      <Info className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-slate-900">{t.title}</p>
                      {t.body && <p className="mt-0.5 text-sm text-slate-600">{t.body}</p>}
                    </div>
                    <button
                      onClick={() => setToasts((x) => x.filter((y) => y.id !== t.id))}
                      className="text-slate-400 hover:text-slate-600"
                      aria-label="close"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </AuthContext.Provider>
          </ToastContext.Provider>
        </SessionUserContext.Provider>
      </CurrencyContext.Provider>
    </LangContext.Provider>
  );
}
