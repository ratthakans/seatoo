/**
 * Website type + spacing scale (plan "website-pro" §6). Plain module — NOT "use client" — so server
 * pages can read these strings (a constant imported from a client module is only a reference there).
 */
export const TYPE = {
  display: "text-4xl font-bold leading-[1.05] tracking-[-0.03em] sm:text-6xl",
  h1: "text-3xl font-bold leading-tight tracking-[-0.025em] sm:text-4xl",
  h2: "text-2xl font-bold leading-snug tracking-[-0.02em] sm:text-3xl",
  body: "text-base leading-relaxed",
  small: "text-sm leading-normal",
} as const;

/** Spacing scale in px (8 / 16 / 24 / 48) and the matching Tailwind steps. */
export const SPACE = { xs: 8, sm: 16, md: 24, lg: 48 } as const;
/** Vertical padding of every website section (48 px). */
export const SECTION_Y = "py-12";
