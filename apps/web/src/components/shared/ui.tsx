"use client";

import { cloneElement, forwardRef, isValidElement, useEffect, useId } from "react";
import Link from "next/link";
import { Loader2, Minus, Plus, Star, X } from "lucide-react";
import { label, toneOf } from "@seatoo/design-tokens";
import { SECTION_Y, SPACE, TYPE } from "./type-scale";

export function cn(...classes: (string | false | null | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

/* ---------------- Button ---------------- */
type Variant = "primary" | "accent" | "secondary" | "outline" | "ghost" | "danger";
type Size = "sm" | "md" | "lg";

const variantCls: Record<Variant, string> = {
  primary: "bg-brand-800 text-white hover:bg-brand-900 shadow-sm",
  accent: "bg-coral-500 text-white hover:bg-coral-600 shadow-sm",
  secondary: "bg-brand-50 text-brand-800 hover:bg-brand-100",
  outline: "border border-slate-300 bg-white text-slate-800 hover:bg-slate-50",
  ghost: "text-slate-700 hover:bg-slate-100",
  danger: "bg-red-600 text-white hover:bg-red-700",
};
const sizeCls: Record<Size, string> = {
  sm: "h-9 px-3 text-sm gap-1.5 rounded-lg",
  md: "h-11 px-4 text-sm gap-2 rounded-xl",
  lg: "h-12 px-6 text-base gap-2 rounded-xl",
};

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  href?: string;
  block?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "primary", size = "md", loading, href, block, className, children, disabled, ...rest },
  ref,
) {
  const cls = cn(
    "inline-flex select-none items-center justify-center font-semibold transition-all duration-150 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50",
    variantCls[variant],
    sizeCls[size],
    block && "w-full",
    className,
  );
  if (href) {
    return (
      <Link href={href} className={cls}>
        {children}
      </Link>
    );
  }
  return (
    <button ref={ref} className={cls} disabled={disabled || loading} {...rest}>
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  );
});

/* ---------------- Badge ---------------- */
type Tone = "neutral" | "brand" | "success" | "warning" | "danger" | "coral";
const toneCls: Record<Tone, string> = {
  neutral: "bg-neutral-100 text-neutral-700 ring-1 ring-inset ring-neutral-200/70",
  brand: "bg-brand-50 text-brand-800 ring-1 ring-inset ring-brand-200/70",
  success: "bg-emerald-50 text-emerald-800 ring-1 ring-inset ring-emerald-200/70",
  warning: "bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-200/70",
  danger: "bg-red-50 text-red-700 ring-1 ring-inset ring-red-200/70",
  coral: "bg-coral-50 text-coral-700 ring-1 ring-inset ring-coral-200/70",
};
export function Badge({
  tone = "neutral",
  className,
  children,
  dot,
}: {
  tone?: Tone;
  className?: string;
  children: React.ReactNode;
  dot?: boolean;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-semibold tracking-tight",
        toneCls[tone],
        className,
      )}
    >
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}

/* ---------------- Card ---------------- */
export function Card({ className, children, ...rest }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("rounded-2xl border border-stone-hairline/90 bg-white shadow-card", className)} {...rest}>
      {children}
    </div>
  );
}

/* ---------------- Inputs ---------------- */
export function Label({ children, htmlFor, className }: { children: React.ReactNode; htmlFor?: string; className?: string }) {
  return (
    <label htmlFor={htmlFor} className={cn("mb-1.5 block text-sm font-medium text-slate-700", className)}>
      {children}
    </label>
  );
}

export const Input = forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }>(function Input(
  { className, invalid, ...rest },
  ref,
) {
  return (
    <input
      ref={ref}
      className={cn(
        "h-11 w-full rounded-xl border bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:outline-none focus:ring-4",
        invalid ? "border-red-400 focus:border-red-500 focus:ring-red-100" : "border-slate-300 focus:border-brand-500 focus:ring-brand-100",
        className,
      )}
      {...rest}
    />
  );
});

export function Select({ className, children, ...rest }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn(
        "h-11 w-full appearance-none rounded-xl border border-slate-300 bg-white bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2216%22 height=%2216%22 fill=%22none%22 stroke=%22%2364748b%22 stroke-width=%222%22><path d=%22M4 6l4 4 4-4%22/></svg>')] bg-[length:16px] bg-[right_12px_center] bg-no-repeat py-0 pl-3.5 pr-9 text-sm leading-normal text-slate-900 focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-100",
        className,
      )}
      {...rest}
    >
      {children}
    </select>
  );
}

export function Field({
  label,
  error,
  hint,
  htmlFor,
  children,
}: {
  label: string;
  error?: string;
  hint?: string;
  htmlFor?: string;
  children: React.ReactNode;
}) {
  const autoId = useId();
  const childProps = isValidElement<{ id?: string; "aria-invalid"?: boolean }>(children) ? children.props : undefined;
  const fieldId = htmlFor ?? childProps?.id ?? autoId;
  const control =
    isValidElement<{ id?: string; "aria-invalid"?: boolean }>(children) && !childProps?.id
      ? cloneElement(children, { id: fieldId, ...(error ? { "aria-invalid": true } : {}) })
      : children;
  return (
    <div>
      <Label htmlFor={fieldId}>{label}</Label>
      {control}
      {error ? (
        <p role="alert" className="mt-1.5 text-xs text-red-600">
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1.5 text-xs text-slate-500">{hint}</p>
      ) : null}
    </div>
  );
}

export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label?: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition",
        checked ? "bg-brand-700" : "bg-slate-300",
      )}
    >
      <span
        className={cn(
          "inline-block h-5 w-5 transform rounded-full bg-white shadow transition",
          checked ? "translate-x-5" : "translate-x-0.5",
        )}
      />
    </button>
  );
}

export function Counter({
  value,
  onChange,
  min = 0,
  max = 99,
}: {
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
}) {
  return (
    <div className="inline-flex items-center gap-3">
      <button
        type="button"
        onClick={() => onChange(Math.max(min, value - 1))}
        disabled={value <= min}
        className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-300 text-slate-700 transition hover:border-slate-500 disabled:opacity-30"
        aria-label="decrease"
      >
        <Minus className="h-4 w-4" />
      </button>
      <span className="tabular w-5 text-center text-sm font-semibold">{value}</span>
      <button
        type="button"
        onClick={() => onChange(Math.min(max, value + 1))}
        disabled={value >= max}
        className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-300 text-slate-700 transition hover:border-slate-500 disabled:opacity-30"
        aria-label="increase"
      >
        <Plus className="h-4 w-4" />
      </button>
    </div>
  );
}

/* ---------------- Segmented / Tabs ---------------- */
export function Segmented<T extends string>({
  value,
  onChange,
  options,
  className,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: React.ReactNode }[];
  className?: string;
}) {
  return (
    <div className={cn("inline-flex rounded-xl bg-slate-100 p-1", className)}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={cn(
            "flex-1 whitespace-nowrap rounded-lg px-3.5 py-1.5 text-sm font-medium transition",
            value === o.value ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Tabs<T extends string>({
  value,
  onChange,
  tabs,
  className,
}: {
  value: T;
  onChange: (v: T) => void;
  tabs: { value: T; label: React.ReactNode; count?: number }[];
  className?: string;
}) {
  return (
    <div className={cn("no-scrollbar flex gap-6 overflow-x-auto border-b border-slate-200", className)}>
      {tabs.map((t) => (
        <button
          key={t.value}
          type="button"
          onClick={() => onChange(t.value)}
          className={cn(
            "-mb-px flex items-center gap-2 whitespace-nowrap border-b-2 pb-3 pt-1 text-sm font-medium transition",
            value === t.value ? "border-brand-800 text-slate-900" : "border-transparent text-slate-500 hover:text-slate-800",
          )}
        >
          {t.label}
          {t.count !== undefined && (
            <span
              className={cn(
                "rounded-full px-1.5 text-xs tabular",
                value === t.value ? "bg-brand-800 text-white" : "bg-slate-100 text-slate-600",
              )}
            >
              {t.count}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}

/* ---------------- Modal / Sheet ---------------- */
export function Modal({
  open,
  onClose,
  title,
  children,
  footer,
  size = "md",
}: {
  open: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  size?: "sm" | "md" | "lg";
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open) return null;
  const w = size === "sm" ? "sm:max-w-sm" : size === "lg" ? "sm:max-w-2xl" : "sm:max-w-md";
  return (
    <div className="fixed inset-0 z-[90] flex items-end justify-center sm:items-center sm:p-4" role="dialog" aria-modal="true">
      <div className="absolute inset-0 animate-fade-in bg-slate-900/50 backdrop-blur-[2px]" onClick={onClose} />
      <div
        className={cn("relative flex max-h-[92vh] w-full animate-slide-up flex-col rounded-t-3xl bg-white shadow-pop sm:rounded-2xl", w)}
      >
        <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-slate-200 sm:hidden" />
        {title !== undefined && (
          <div className="flex items-center justify-between gap-4 px-5 pb-2 pt-4 sm:px-6 sm:pt-5">
            <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
            <button
              onClick={onClose}
              className="-mr-2 rounded-full p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              aria-label="close"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        )}
        <div className="overflow-y-auto px-5 pb-5 sm:px-6 sm:pb-6">{children}</div>
        {footer && <div className="border-t border-slate-100 px-5 py-4 sm:px-6">{footer}</div>}
      </div>
    </div>
  );
}

/* ---------------- Misc ---------------- */
export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-xl bg-stone-hairline/70", className)} />;
}

export function Rating({ value, reviews, className }: { value: number; reviews?: number; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 text-sm", className)}>
      <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
      <span className="font-semibold text-slate-900 tabular">{value.toFixed(value >= 4.95 ? 2 : 1)}</span>
      {reviews !== undefined && <span className="text-slate-500 tabular">({reviews.toLocaleString()})</span>}
    </span>
  );
}

export function EmptyState({
  icon,
  title,
  body,
  action,
}: {
  icon?: React.ReactNode;
  title: string;
  body?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-slate-300 px-6 py-14 text-center">
      {icon && <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-500">{icon}</div>}
      <p className="text-base font-semibold text-slate-900">{title}</p>
      {body && <p className="mt-1 max-w-sm text-sm text-slate-500">{body}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Avatar({ name, className }: { name: string; className?: string }) {
  const parts = name.trim().split(/\s+/);
  const ini = ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase();
  return (
    <span
      className={cn(
        "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-100 text-sm font-semibold text-brand-800",
        className,
      )}
    >
      {ini}
    </span>
  );
}

export function Stepper({ steps, current }: { steps: string[]; current: number }) {
  return (
    <ol className="flex items-center gap-2">
      {steps.map((s, i) => (
        <li key={s} className="flex flex-1 items-center gap-2">
          <span
            className={cn(
              "flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold tabular",
              i < current
                ? "bg-brand-800 text-white"
                : i === current
                  ? "border-2 border-brand-800 text-brand-800"
                  : "border border-slate-300 text-slate-400",
            )}
          >
            {i + 1}
          </span>
          <span className={cn("hidden text-sm font-medium sm:inline", i <= current ? "text-slate-900" : "text-slate-400")}>{s}</span>
          {i < steps.length - 1 && <span className={cn("h-px flex-1", i < current ? "bg-brand-800" : "bg-slate-200")} />}
        </li>
      ))}
    </ol>
  );
}

/** `priority` for images above the fold (hero): load at once instead of when scrolled to. */
export function Img({ src, alt, className, priority = false }: { src: string; alt: string; className?: string; priority?: boolean }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : "auto"}
      className={cn("object-cover", className)}
    />
  );
}

/* ---------------- Website design system (W-1, plan "website-pro" §6) ----------------
 * Type: 5 sizes only — Display / H1 / H2 / Body / Small. Spacing: 8 / 16 / 24 / 48 px
 * (Tailwind 2 / 4 / 6 / 12). Colours: the Tailwind theme tokens (brand = sea/navy, coral = primary button,
 * linen, stone-hairline) and `toneOf()` for statuses — no other colours.
 */
export { SECTION_Y, SPACE, TYPE };

/** Section heading: small eyebrow, title (H2) and an optional one-line sub. */
export function SectionHeader({
  eyebrow,
  title,
  sub,
  center,
  as: Heading = "h2",
  className,
  dark,
}: {
  eyebrow?: string;
  title: string;
  sub?: string;
  center?: boolean;
  as?: "h1" | "h2";
  className?: string;
  /** On navy / photo backgrounds. */
  dark?: boolean;
}) {
  return (
    <div className={cn("mb-6 max-w-2xl", center && "mx-auto text-center", className)}>
      {eyebrow && <p className={cn(TYPE.small, "mb-2 font-semibold", dark ? "text-brand-200" : "text-brand-600")}>{eyebrow}</p>}
      <Heading className={cn(Heading === "h1" ? TYPE.h1 : TYPE.h2, dark ? "text-white" : "text-slate-900")}>{title}</Heading>
      {sub && <p className={cn(TYPE.body, "mt-2", dark ? "text-white/80" : "text-slate-600")}>{sub}</p>}
    </div>
  );
}

/** An island route's status. Kept structural so this file needs no domain import. */
export type IslandStatus = "live" | "soon" | "info";

/**
 * Island status pill: live = bookable, soon = coming soon, info = travel info.
 * Words and colours come from design tokens (`route.<status>` / `toneOf("route", status)`).
 */
export function StatusBadge({ status, lang, className }: { status: IslandStatus; lang: "th" | "en"; className?: string }) {
  const color = toneOf("route", status);
  return (
    <span
      data-testid="status-badge"
      data-status={status}
      className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold", className)}
      style={{ color, backgroundColor: `color-mix(in srgb, ${color} 12%, white)` }}
    >
      <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-current" />
      {label(`route.${status}`, lang)}
    </span>
  );
}

/**
 * Island card (one card style for the whole website): 4:3 photo, name, airport line, status badge.
 * `image: null` → a clean sea-tone gradient with the island's name. Never pass another island's photo.
 */
export function IslandCard({
  id,
  href,
  name,
  sub,
  status,
  lang,
  image,
  className,
}: {
  id: string;
  href: string;
  name: string;
  sub: string;
  status: IslandStatus;
  lang: "th" | "en";
  image: string | null;
  className?: string;
}) {
  return (
    <Link
      href={href}
      data-testid="island-card"
      data-island={id}
      data-status={status}
      className={cn(
        "group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-stone-hairline bg-white shadow-card transition hover:shadow-pop focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400",
        className,
      )}
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-brand-800">
        {image ? (
          <Img src={image} alt={name} className="h-full w-full transition duration-500 group-hover:scale-105" />
        ) : (
          <div data-no-photo className="flex h-full w-full items-center justify-center bg-gradient-to-br from-brand-500 to-brand-800 p-4">
            <span className="text-center text-lg font-semibold text-white/90">{name}</span>
          </div>
        )}
        <StatusBadge status={status} lang={lang} className="absolute left-2 top-2 shadow-sm" />
      </div>
      <div className="flex min-w-0 flex-col gap-1 p-4">
        <h3 className="truncate text-base font-semibold text-slate-900 group-hover:text-brand-700">{name}</h3>
        <p className="truncate text-sm text-slate-500">{sub}</p>
      </div>
    </Link>
  );
}
