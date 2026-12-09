"use client";

import { AlertTriangle, WifiOff } from "lucide-react";
import { label } from "@seatoo/design-tokens";
import { useT } from "@/components/shared/providers";
import { Button, Card } from "@/components/shared/ui";
import { apiErrorText } from "@/components/backoffice/status";

/**
 * R-12 · Error card with a retry button for a panel whose data failed to load.
 * The text comes from the API error code (`apiErrorText`), never the raw code.
 */
export function LoadErrorCard({
  error,
  onRetry,
  what,
  className,
}: {
  error: string;
  onRetry: () => void;
  /** What failed, e.g. t("โหลดรายชื่อคนขับไม่สำเร็จ", "Could not load drivers"). */
  what?: string;
  className?: string;
}) {
  const { lang } = useT();
  const Icon = error === "offline" ? WifiOff : AlertTriangle;
  return (
    <Card
      role="alert"
      data-testid="load-error"
      className={`flex flex-wrap items-center gap-3 border-red-200 bg-red-50 p-4 text-sm text-red-900 ${className ?? ""}`}
    >
      <Icon className="h-5 w-5 shrink-0 text-red-600" />
      <span className="min-w-0 flex-1">
        {what && <span className="font-semibold">{what} · </span>}
        {apiErrorText(error, lang)}
      </span>
      <Button size="sm" variant="outline" onClick={onRetry}>
        {label("action.retry", lang)}
      </Button>
    </Card>
  );
}
