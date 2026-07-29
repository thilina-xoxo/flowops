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
  draft: "border-slate-200 bg-slate-50 text-slate-700",
  submitted: "border-blue-200 bg-blue-50 text-blue-700",
  pending_manager: "border-amber-200 bg-amber-50 text-amber-800",
  pending_finance: "border-amber-200 bg-amber-50 text-amber-800",
  pending_director: "border-amber-200 bg-amber-50 text-amber-800",
  pending: "border-slate-200 bg-slate-50 text-slate-700",
  active: "border-blue-200 bg-blue-50 text-blue-700",
  approved: "border-emerald-200 bg-emerald-50 text-emerald-700",
  rejected: "border-red-200 bg-red-50 text-red-700",
  cancelled: "border-slate-200 bg-slate-50 text-slate-600",
  inactive: "border-slate-200 bg-slate-50 text-slate-600",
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
  if (status.startsWith("pending") || status === "active") {
    return <Clock3 className="size-3" aria-hidden="true" />;
  }
  if (status === "approved") return <CheckCircle2 className="size-3" aria-hidden="true" />;
  if (status === "rejected") return <XCircle className="size-3" aria-hidden="true" />;
  return <Circle className="size-3" aria-hidden="true" />;
}
