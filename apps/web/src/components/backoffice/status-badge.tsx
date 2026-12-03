import { toneOf } from "@seatoo/design-tokens";
import { cn } from "@/components/shared/ui";

/**
 * Status pill coloured from the design tokens (`toneOf`), so a status has the same colour on
 * the website, both apps and the Backoffice. Text comes from the caller (`guaranteeLabel` etc.).
 */
export function StatusBadge({
  kind,
  status,
  children,
  className,
}: {
  kind: "booking" | "guarantee" | "lead";
  status: string;
  children: React.ReactNode;
  className?: string;
}) {
  const color = toneOf(kind, status);
  return (
    <span
      data-status={status}
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-semibold tracking-tight ring-1 ring-inset",
        className,
      )}
      style={{
        color,
        backgroundColor: `color-mix(in srgb, ${color} 10%, white)`,
        ["--tw-ring-color" as string]: `color-mix(in srgb, ${color} 25%, white)`,
      }}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {children}
    </span>
  );
}
