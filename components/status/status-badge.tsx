import {
  CheckCircle2,
  Circle,
  Clock3,
  FilePenLine,
  Send,
  XCircle,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { formatStatus } from "@/lib/formatters";

const statusStyles: Record<string, string> = {
  draft:
    "border-[color:var(--status-draft-border)] bg-[var(--status-draft-bg)] text-[color:var(--status-draft-text)]",
  submitted:
    "border-[color:var(--status-info-border)] bg-[var(--status-info-bg)] text-[color:var(--status-info-text)]",
  pending_manager:
    "border-[color:var(--status-warning-border)] bg-[var(--status-warning-bg)] text-[color:var(--status-warning-text)]",
  pending_finance:
    "border-[color:var(--status-warning-border)] bg-[var(--status-warning-bg)] text-[color:var(--status-warning-text)]",
  pending_director:
    "border-[color:var(--status-warning-border)] bg-[var(--status-warning-bg)] text-[color:var(--status-warning-text)]",
  awaiting_employee_response:
    "border-[color:var(--status-warning-border)] bg-[var(--status-warning-bg)] text-[color:var(--status-warning-text)]",
  pending:
    "border-[color:var(--status-draft-border)] bg-[var(--status-draft-bg)] text-[color:var(--status-draft-text)]",
  active:
    "border-[color:var(--status-info-border)] bg-[var(--status-info-bg)] text-[color:var(--status-info-text)]",
  changes_requested:
    "border-[color:var(--status-warning-border)] bg-[var(--status-warning-bg)] text-[color:var(--status-warning-text)]",
  approved:
    "border-[color:var(--status-success-border)] bg-[var(--status-success-bg)] text-[color:var(--status-success-text)]",
  rejected:
    "border-[color:var(--status-error-border)] bg-[var(--status-error-bg)] text-[color:var(--status-error-text)]",
  cancelled:
    "border-[color:var(--status-draft-border)] bg-[var(--status-draft-bg)] text-[color:var(--status-draft-text)]",
  inactive:
    "border-[color:var(--status-draft-border)] bg-[var(--status-draft-bg)] text-[color:var(--status-draft-text)]",
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <Badge
      variant="outline"
      className={cn("gap-1.5 capitalize", statusStyles[status] ?? statusStyles.inactive)}
    >
      <StatusIcon status={status} />
      {formatStatus(status)}
    </Badge>
  );
}

function StatusIcon({ status }: { status: string }) {
  if (status === "draft") return <FilePenLine className="size-3" aria-hidden="true" />;
  if (status === "submitted") return <Send className="size-3" aria-hidden="true" />;
  if (status.startsWith("pending") || status === "active" || status === "changes_requested") {
    return <Clock3 className="size-3" aria-hidden="true" />;
  }
  if (status === "awaiting_employee_response") {
    return <Clock3 className="size-3" aria-hidden="true" />;
  }
  if (status === "approved") return <CheckCircle2 className="size-3" aria-hidden="true" />;
  if (status === "rejected") return <XCircle className="size-3" aria-hidden="true" />;
  return <Circle className="size-3" aria-hidden="true" />;
}
