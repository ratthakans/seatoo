export type F3VariantId = "f3-1" | "f3-2" | "f3-3";

// Studio-crafted anatomically graceful soaring Manta Ray (viewBox 0 0 100 100)
const MANTA_PATH =
  "M 56.5 23.5 C 58.2 20.6, 61.5 19.8, 61.8 21.6 C 61.9 23.6, 60.4 25.4, 62.6 27.6 C 64.8 29.8, 66.8 28.4, 68.7 28.6 C 70.5 28.8, 69.8 32.1, 66.9 33.8 C 72.5 45.2, 76.2 59.5, 71.2 74.5 C 62.4 64.2, 51.8 57.6, 40.8 59.2 C 33.4 66.4, 24.8 73.6, 13.5 79.8 C 21.6 71.2, 28.8 63.2, 34.4 54.4 C 33.2 42.6, 26.2 31.8, 14.2 24.4 C 29.6 19.2, 44.8 21.8, 56.5 23.5 Z";

// Subtle 3D banking underside crescent (preserves silhouette integrity)
const MANTA_BELLY_GLINT =
  "M 41.5 57.5 C 50.2 53.2, 58.2 46.2, 63.8 37.8 C 59.4 47.6, 51.5 55.2, 41.5 57.5 Z";

// Tapered calligraphic Andaman ocean wave ribbon
const OCEAN_WAVE_PRIMARY =
  "M 18 85.2 C 31 79.4, 44 79.8, 57 83.8 C 67.5 87, 77 85.8, 86 80.5 C 77.5 88.2, 66.5 90.2, 55.2 86.6 C 43 82.6, 31 82.2, 18 85.2 Z";

const OCEAN_WAVE_SECONDARY =
  "M 34 91.2 C 44.5 88.4, 54.5 89.2, 64.5 91.8 C 71.5 93.6, 78 92.6, 83.5 89.6 C 77.5 94.4, 70.2 95.6, 62.8 93.4 C 53.5 90.8, 44 90.2, 34 91.2 Z";

/**
 * F3-1: Andaman Turquoise & Sunset Coral
 */
export function F3MarkAndaman({
  className = "h-16 w-16",
  surface = "light",
}: {
  className?: string;
  surface?: "light" | "dark" | "bare";
}) {
  const isDark = surface === "dark";
  return (
    <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="f31-sun" x1="52" y1="12" x2="80" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FF8C69" />
          <stop offset="100%" stopColor="#E64F33" />
        </linearGradient>
        <linearGradient id="f31-wave" x1="18" y1="84" x2="86" y2="82" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0D8B9E" />
          <stop offset="55%" stopColor="#18B7C9" />
          <stop offset="100%" stopColor="#62E3EA" />
        </linearGradient>
        <linearGradient id="f31-bg" x1="0" y1="0" x2="100" y2="100" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#052436" />
          <stop offset="100%" stopColor="#0B4761" />
        </linearGradient>
      </defs>

      {surface !== "bare" && (
        <rect
          width="100"
          height="100"
          rx="24"
          fill={isDark ? "url(#f31-bg)" : "#FFFFFF"}
          stroke={isDark ? "none" : "#E7E2D8"}
          strokeWidth={isDark ? "0" : "1.6"}
        />
      )}

      <circle cx="67" cy="27" r="15" fill="url(#f31-sun)" />
      <path d={MANTA_PATH} fill={isDark ? "#FFFFFF" : "#063349"} />
      <path d={MANTA_BELLY_GLINT} fill={isDark ? "#0A425B" : "#FFFFFF"} fillOpacity="0.88" />
      <path d={OCEAN_WAVE_PRIMARY} fill="url(#f31-wave)" />
      <path d={OCEAN_WAVE_SECONDARY} fill={isDark ? "#67E8F9" : "#22B8CF"} fillOpacity="0.8" />
    </svg>
  );
}

/**
 * F3-2: Aegean Cobalt & Golden Apricot
 */
export function F3MarkEditorial({
  className = "h-16 w-16",
  surface = "light",
}: {
  className?: string;
  surface?: "light" | "dark" | "bare";
}) {
  const isDark = surface === "dark";
  return (
    <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="f32-sun" x1="52" y1="12" x2="80" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F6BD60" />
          <stop offset="100%" stopColor="#E76F51" />
        </linearGradient>
        <linearGradient id="f32-manta" x1="14" y1="20" x2="74" y2="76" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0A2E5C" />
          <stop offset="100%" stopColor="#165788" />
        </linearGradient>
        <linearGradient id="f32-bg" x1="0" y1="0" x2="100" y2="100" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#092140" />
          <stop offset="100%" stopColor="#154A78" />
        </linearGradient>
      </defs>

      {surface !== "bare" && (
        <rect
          width="100"
          height="100"
          rx="24"
          fill={isDark ? "url(#f32-bg)" : "#FBF9F5"}
          stroke={isDark ? "none" : "#E7E0D3"}
          strokeWidth={isDark ? "0" : "1.6"}
        />
      )}

      <circle cx="67" cy="27" r="15" fill="url(#f32-sun)" />
      <path d={MANTA_PATH} fill={isDark ? "#FBF9F5" : "url(#f32-manta)"} />
      <path d={MANTA_BELLY_GLINT} fill={isDark ? "#12416C" : "#FBF9F5"} fillOpacity="0.88" />
      <path d={OCEAN_WAVE_PRIMARY} fill="#2EC4B6" />
      <path d={OCEAN_WAVE_SECONDARY} fill="#2EC4B6" fillOpacity="0.55" />
    </svg>
  );
}

/**
 * F3-3: Deep Lagoon Reef & Pearl
 */
export function F3MarkLagoon({
  className = "h-16 w-16",
  surface = "dark",
}: {
  className?: string;
  surface?: "light" | "dark" | "bare";
}) {
  const isDark = surface === "dark";
  return (
    <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="f33-bg" x1="4" y1="2" x2="96" y2="98" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#042831" />
          <stop offset="55%" stopColor="#0A5463" />
          <stop offset="100%" stopColor="#128391" />
        </linearGradient>
        <linearGradient id="f33-sun" x1="52" y1="12" x2="80" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FF8262" />
          <stop offset="100%" stopColor="#E64A32" />
        </linearGradient>
        <linearGradient id="f33-sea" x1="0" y1="70" x2="100" y2="100" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#26C6DA" stopOpacity="0.32" />
          <stop offset="100%" stopColor="#80DEEA" stopOpacity="0.12" />
        </linearGradient>
      </defs>

      {surface !== "bare" && (
        <rect
          width="100"
          height="100"
          rx="24"
          fill={isDark ? "url(#f33-bg)" : "#FFFFFF"}
          stroke={isDark ? "none" : "#DCE7E8"}
          strokeWidth={isDark ? "0" : "1.6"}
        />
      )}

      {surface === "dark" && (
        <path
          d="M 0 74 C 22 66, 42 68, 60 74 C 76 79, 89 77, 100 71 V 76 C 100 89.2548, 89.2548 100, 76 100 H 24 C 10.7452 100, 0 89.2548, 0 76 V 74 Z"
          fill="url(#f33-sea)"
        />
      )}

      <circle cx="67" cy="27" r="15" fill="url(#f33-sun)" />
      <path d={MANTA_PATH} fill={isDark ? "#FFFFFF" : "#063C47"} />
      <path d={MANTA_BELLY_GLINT} fill={isDark ? "#0A5463" : "#FFFFFF"} fillOpacity="0.88" />
      <path d={OCEAN_WAVE_PRIMARY} fill={isDark ? "#5EEAD4" : "#0E8594"} />
      <path d={OCEAN_WAVE_SECONDARY} fill={isDark ? "#99F6E4" : "#2BB8C4"} fillOpacity="0.7" />
    </svg>
  );
}

export function F3Wordmark({
  colorClass = "text-[#063349]",
  sizeClass = "text-3xl",
}: {
  colorClass?: string;
  sizeClass?: string;
}) {
  return (
    <span className={`font-extrabold tracking-[-0.045em] select-none ${colorClass} ${sizeClass}`}>
      seatoo
    </span>
  );
}
