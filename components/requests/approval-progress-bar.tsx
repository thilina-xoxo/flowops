import { CheckCircle2, Circle, Clock3, Info, XCircle } from "lucide-react";

import { formatStatus } from "@/lib/formatters";
import { cn } from "@/lib/utils";

type ProgressStep = {
  id: string;
  stage: string;
  stepOrder: number;
  status: string;
  assignedApproverName: string | null;
};

type DisplayStep = {
  key: string;
  label: string;
  status: "completed" | "current" | "pending" | "rejected" | "information" | "cancelled";
  statusLabel: string;
  approverName?: string | null;
};

export function ApprovalProgressBar({
  requestStatus,
  steps,
}: {
  requestStatus: string;
  steps: ProgressStep[];
}) {
  const displaySteps = buildDisplaySteps(requestStatus, steps);

  return (
    <section className="grid min-w-0 gap-4 rounded-lg border bg-card p-5">
      <div>
        <h2 className="text-base font-semibold">Approval progress</h2>
      </div>

      <ol className="flex min-w-0 gap-0 overflow-x-auto pb-1 sm:overflow-visible">
        {displaySteps.map((step, index) => (
          <li
            key={step.key}
            className="relative grid min-w-[8.5rem] flex-1 justify-items-center gap-2 px-2 text-center text-sm first:pl-0 last:pr-0 sm:min-w-0"
          >
            {index < displaySteps.length - 1 ? (
              <span className="absolute left-1/2 top-4 h-px w-full bg-border" aria-hidden="true" />
            ) : null}
            <span
              className={cn(
                "relative z-10 flex size-8 items-center justify-center rounded-full border bg-background",
                step.status === "completed" &&
                  "border-[color:var(--status-success-border)] bg-[var(--status-success-bg)] text-[color:var(--status-success-text)]",
                step.status === "current" &&
                  "border-[color:var(--status-info-border)] bg-[var(--status-info-bg)] text-[color:var(--status-info-text)]",
                step.status === "information" &&
                  "border-[color:var(--status-warning-border)] bg-[var(--status-warning-bg)] text-[color:var(--status-warning-text)]",
                step.status === "rejected" &&
                  "border-[color:var(--status-error-border)] bg-[var(--status-error-bg)] text-[color:var(--status-error-text)]",
                step.status === "cancelled" &&
                  "border-[color:var(--status-draft-border)] bg-[var(--status-draft-bg)] text-[color:var(--status-draft-text)]"
              )}
            >
              <ProgressIcon status={step.status} />
            </span>
            <div className="grid min-w-0 gap-1">
              <p className="font-medium leading-tight">{step.label}</p>
              <p className="text-xs text-muted-foreground">{step.statusLabel}</p>
              {step.approverName ? (
                <p className="truncate text-xs text-muted-foreground" title={step.approverName}>
                  {step.approverName}
                </p>
              ) : null}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

function buildDisplaySteps(requestStatus: string, steps: ProgressStep[]): DisplayStep[] {
  const submittedStatus =
    requestStatus === "draft"
      ? { status: "pending" as const, statusLabel: "Pending" }
      : { status: "completed" as const, statusLabel: "Submitted" };

  const mappedSteps = steps.map((step) => ({
    key: step.id,
    label: formatStage(step.stage),
    status: mapStepStatus(step.status),
    statusLabel: formatStatus(step.status),
    approverName: step.assignedApproverName,
  }));

  const finalStatus = getFinalStatus(requestStatus);

  return [
    {
      key: "submitted",
      label: "Submitted",
      ...submittedStatus,
    },
    ...mappedSteps,
    {
      key: "final",
      label: requestStatus === "rejected" ? "Rejected" : "Approved for Payment",
      ...finalStatus,
    },
  ];
}

function mapStepStatus(status: string): DisplayStep["status"] {
  if (status === "approved") return "completed";
  if (status === "active") return "current";
  if (status === "changes_requested") return "information";
  if (status === "rejected") return "rejected";
  if (status === "cancelled") return "cancelled";
  return "pending";
}

function getFinalStatus(requestStatus: string): Pick<DisplayStep, "status" | "statusLabel"> {
  if (requestStatus === "approved") {
    return { status: "completed", statusLabel: "Complete" };
  }

  if (requestStatus === "rejected") {
    return { status: "rejected", statusLabel: "Rejected" };
  }

  if (requestStatus === "cancelled") {
    return { status: "cancelled", statusLabel: "Cancelled" };
  }

  return { status: "pending", statusLabel: "Pending" };
}

function formatStage(stage: string) {
  if (stage === "manager") return "Manager";
  if (stage === "finance") return "Finance";
  if (stage === "director") return "Director";
  return formatStatus(stage);
}

function ProgressIcon({ status }: { status: DisplayStep["status"] }) {
  if (status === "completed") return <CheckCircle2 className="size-4" aria-hidden="true" />;
  if (status === "current") return <Clock3 className="size-4" aria-hidden="true" />;
  if (status === "information") return <Info className="size-4" aria-hidden="true" />;
  if (status === "rejected") return <XCircle className="size-4" aria-hidden="true" />;
  return <Circle className="size-4" aria-hidden="true" />;
}
