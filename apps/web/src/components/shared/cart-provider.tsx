"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, ShoppingBag, Sparkles } from "lucide-react";
import { MARKETPLACE_CATALOG } from "@seatoo/domain/marketplace";
import { evaluateCart, type CartEvaluation, type CartLineInput } from "@seatoo/domain/orders";
import { useCurrency, useT } from "./providers";

const STORAGE_KEY = "seatoo_trip_cart_v1";

interface CartContextValue {
  items: CartLineInput[];
  evaluation: CartEvaluation;
  hydrated: boolean;
  addItem: (item: Omit<CartLineInput, "id">) => void;
  removeItem: (id: string) => void;
  updateItemDate: (id: string, date: string) => void;
  updateItemPax: (id: string, pax: number) => void;
  clearCart: () => void;
}

const EMPTY_EVAL = evaluateCart([]);
/** The core transfer is booked on /book, never paid in the cart (R-1) — keep it out of the cart totals. */
const TRANSFER_SLUGS = new Set(MARKETPLACE_CATALOG.filter((i) => i.kind === "transfer").map((i) => i.slug));

const CartContext = createContext<CartContextValue>({
  items: [],
  evaluation: EMPTY_EVAL,
  hydrated: false,
  addItem: () => {},
  removeItem: () => {},
  updateItemDate: () => {},
  updateItemPax: () => {},
  clearCart: () => {},
});

export function useCart() {
  return useContext(CartContext);
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartLineInput[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setItems(parsed as CartLineInput[]);
      }
    } catch {
      /* ignore storage errors */
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      /* ignore storage errors */
    }
  }, [items, hydrated]);

  const addItem = useCallback((draft: Omit<CartLineInput, "id">) => {
    const id = `ci-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    setItems((prev) => [...prev, { ...draft, id }]);
  }, []);

  const removeItem = useCallback((id: string) => {
    setItems((prev) => prev.filter((x) => x.id !== id));
  }, []);

  const updateItemDate = useCallback((id: string, date: string) => {
    setItems((prev) => prev.map((x) => (x.id === id ? { ...x, date } : x)));
  }, []);

  const updateItemPax = useCallback((id: string, pax: number) => {
    const safe = Math.max(1, Math.min(20, Math.floor(pax)));
    setItems((prev) => prev.map((x) => (x.id === id ? { ...x, pax: safe } : x)));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const evaluation = useMemo(() => evaluateCart(items.filter((i) => !TRANSFER_SLUGS.has(i.itemSlug))), [items]);

  const value = useMemo<CartContextValue>(
    () => ({ items, evaluation, hydrated, addItem, removeItem, updateItemDate, updateItemPax, clearCart }),
    [items, evaluation, hydrated, addItem, removeItem, updateItemDate, updateItemPax, clearCart],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

/**
 * Boutique Coastal Editorial Floating Trip Cart Pill (SEATOO v10.1).
 * Visible on storefront & PDP pages whenever the guest has 1+ items in their Unified Trip Cart.
 */
export function FloatingCartPill() {
  const pathname = usePathname();
  const { t } = useT();
  const { money } = useCurrency();
  const { evaluation, hydrated } = useCart();

  if (!hydrated || evaluation.lines.length === 0) return null;
  if (pathname === "/cart" || pathname.startsWith("/dashboard") || pathname.startsWith("/order/")) return null;

  const count = evaluation.lines.length;
  const hasDiscount = evaluation.bundleDiscountThb > 0;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-5 z-40 flex justify-center px-4 sm:justify-end sm:pr-6">
      <Link
        href="/cart"
        className="pointer-events-auto flex items-center gap-3.5 rounded-full bg-brand-900 py-2.5 pl-4 pr-3 text-white shadow-pop ring-1 ring-white/15 transition hover:bg-brand-800 active:scale-[0.98]"
      >
        <span className="relative flex h-9 w-9 items-center justify-center rounded-full bg-coral-500 text-white">
          <ShoppingBag className="h-4 w-4" />
          <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-white px-1 text-[11px] font-extrabold text-brand-900 tabular">
            {count}
          </span>
        </span>
        <div className="pr-1 text-left">
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-bold tracking-wide text-brand-100">
              {t(`ตะกร้าทริป (${count} รายการ)`, `Trip Cart (${count})`)}
            </span>
            {hasDiscount && (
              <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                <Sparkles className="h-2.5 w-2.5" />-{Math.round(evaluation.bundleDiscountRate * 100)}%
              </span>
            )}
          </div>
          <p className="text-sm font-extrabold text-white tabular">{money(evaluation.totalThb)}</p>
        </div>
        <span className="inline-flex h-9 items-center gap-1 rounded-full bg-white/15 px-3.5 text-xs font-bold text-white">
          {t("ชำระเงิน", "Checkout")}
          <ArrowRight className="h-3.5 w-3.5" />
        </span>
      </Link>
    </div>
  );
}
