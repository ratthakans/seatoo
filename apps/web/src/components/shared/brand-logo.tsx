import { F3MarkEditorial } from "@/components/shared/f3-logo-variants";

export function SeatooMark({
  className = "h-9 w-9",
  variant = "dark",
}: {
  className?: string;
  variant?: "icon" | "bare" | "dark";
}) {
  const surface = variant === "bare" ? "bare" : variant === "icon" ? "light" : "dark";
  return <F3MarkEditorial className={className} surface={surface} />;
}

export function SeatooLogo({
  variant = "dark",
  size = "md",
  showOpsBadge = false,
  className,
}: {
  variant?: "dark" | "icon";
  size?: "sm" | "md";
  showOpsBadge?: boolean;
  className?: string;
}) {
  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className ?? ""}`}>
      <SeatooMark variant={variant} className={size === "sm" ? "h-8 w-8" : "h-9 w-9"} />
      <span className="flex items-center gap-1.5 leading-none">
        <span
          className={`font-extrabold tracking-[-0.04em] text-[#0A2E5C] ${
            size === "sm" ? "text-[17px]" : "text-[21px]"
          }`}
        >
          seatoo
        </span>
        {showOpsBadge && (
          <span className="rounded bg-neutral-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
            Ops
          </span>
        )}
      </span>
    </span>
  );
}
