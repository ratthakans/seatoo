"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";
import { Cart, LText, Lang } from "@seatoo/domain/types";
import { addDays } from "@seatoo/domain/engine";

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

/* ---------------- Cart ---------------- */
export function defaultCart(): Cart {
  const base = new Date();
  base.setDate(base.getDate() + 7);
  const date = base.toISOString().slice(0, 10);
  return {
    search: { from: "hdy", to: "koh-lipe", date, returnDate: addDays(date, 3), pax: 2, flightCode: "FD3102", flightTime: "08:05" },
    experiences: [],
    rentals: [],
    delayProtection: true,
    tryOn: [],
  };
}

interface CartCtx {
  cart: Cart;
  ready: boolean;
  setCart: (updater: (c: Cart) => Cart) => void;
  resetCart: () => void;
  itemCount: number;
}
const CartContext = createContext<CartCtx | null>(null);
export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart outside provider");
  return ctx;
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

export function Providers({ children, initialLang }: { children: React.ReactNode; initialLang: Lang }) {
  const router = useRouter();
  const [lang, setLangState] = useState<Lang>(initialLang);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [cart, setCartState] = useState<Cart>(defaultCart);
  const [ready, setReady] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [authNext, setAuthNext] = useState<string | undefined>();

  useEffect(() => {
    try {
      const raw = localStorage.getItem("seatoo_cart");
      if (raw) {
        const parsed = JSON.parse(raw) as Cart;
        if (parsed?.search) setCartState({ ...defaultCart(), ...parsed });
      }
    } catch {
      /* ignore */
    }
    setReady(true);
  }, []);

  const setCart = useCallback((updater: (c: Cart) => Cart) => {
    setCartState((prev) => {
      const next = updater(prev);
      try {
        localStorage.setItem("seatoo_cart", JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  }, []);

  const resetCart = useCallback(() => {
    setCartState((prev) => {
      const fresh = { ...defaultCart(), search: prev.search };
      localStorage.setItem("seatoo_cart", JSON.stringify(fresh));
      return fresh;
    });
  }, []);

  const setLang = useCallback(
    (next: Lang) => {
      document.cookie = `lang=${next}; path=/; max-age=31536000`;
      setLangState(next);
      router.refresh();
    },
    [router],
  );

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

  const itemCount = (cart.transfer ? 1 : 0) + (cart.stay ? 1 : 0) + cart.experiences.length + cart.rentals.filter((r) => r.qty > 0).length;

  return (
    <LangContext.Provider value={langValue}>
      <ToastContext.Provider value={pushToast}>
        <CartContext.Provider value={{ cart, ready, setCart, resetCart, itemCount }}>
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
            {children}
            <div className="pointer-events-none fixed inset-x-0 top-3 z-[100] flex flex-col items-center gap-2 px-3 sm:items-end sm:pr-5">
              {toasts.map((t) => (
                <div
                  key={t.id}
                  className="pointer-events-auto flex w-full max-w-sm animate-toast items-start gap-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-pop"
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
        </CartContext.Provider>
      </ToastContext.Provider>
    </LangContext.Provider>
  );
}
