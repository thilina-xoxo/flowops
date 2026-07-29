import { GitBranch } from "lucide-react";

import { cn } from "@/lib/utils";

export function ProductMark({
  compact = false,
  className,
  subtitleClassName,
}: {
  compact?: boolean;
  className?: string;
  subtitleClassName?: string;
}) {
  return (
    <div className={cn("flex min-w-0 items-center gap-2.5", className)}>
      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
        <GitBranch className="size-4" aria-hidden="true" />
      </span>
      {!compact ? (
        <span className="min-w-0">
          <span className="block text-sm font-semibold leading-none">FlowOps</span>
          <span
            className={cn("mt-1 block truncate text-xs text-muted-foreground", subtitleClassName)}
          >
            Business Workflow Management
          </span>
        </span>
      ) : null}
    </div>
  );
}

export function InitialsAvatar({
  name,
  className,
}: {
  name: string | null | undefined;
  className?: string;
}) {
  const initials =
    name
      ?.split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "FO";

  return (
    <span
      className={cn(
        "flex size-8 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-medium text-secondary-foreground",
        className
      )}
      aria-hidden="true"
    >
      {initials}
    </span>
  );
}
