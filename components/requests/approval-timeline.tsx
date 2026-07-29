import { InitialsAvatar } from "@/components/brand/product-mark";
import { StatusBadge } from "@/components/status/status-badge";
import { formatDateTime, formatStatus } from "@/lib/formatters";
import { cn } from "@/lib/utils";

type TimelineStep = {
  id: string;
  stage: string;
  stepOrder: number;
  status: string;
  assignedApproverName: string | null;
  activatedAt: string | null;
  actedAt: string | null;
  approvalComment: {
    body: string;
    createdAt: string;
    authorName: string | null;
  } | null;
};

export function ApprovalTimeline({ steps }: { steps: TimelineStep[] }) {
  if (!steps.length) {
    return (
      <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
        Approval stages will appear after this request is submitted.
      </p>
    );
  }

  return (
    <ol className="grid gap-0">
      {steps.map((step, index) => (
        <li key={step.id} className="relative grid grid-cols-[2rem_1fr] gap-3 pb-5 last:pb-0">
          {index < steps.length - 1 ? (
            <span className="absolute left-4 top-8 h-[calc(100%-2rem)] w-px bg-border" />
          ) : null}
          <span
            className={cn(
              "z-10 flex size-8 items-center justify-center rounded-full border bg-background text-sm font-medium",
              step.status === "active" && "border-primary"
            )}
          >
            {step.stepOrder}
          </span>
          <div className="rounded-lg border bg-background p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex min-w-0 items-center gap-3">
                <InitialsAvatar name={step.assignedApproverName} />
                <div className="min-w-0">
                  <p className="font-medium">{formatStatus(step.stage)}</p>
                  <p className="text-sm text-muted-foreground">
                    {step.assignedApproverName ?? "Unassigned approver"}
                  </p>
                </div>
              </div>
              <StatusBadge status={step.status} />
            </div>
            <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-muted-foreground">Activated</dt>
                <dd className="font-medium">{formatDateTime(step.activatedAt)}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Decision time</dt>
                <dd className="font-medium">{formatDateTime(step.actedAt)}</dd>
              </div>
            </dl>
            {step.approvalComment ? (
              <div className="mt-4 rounded-lg bg-muted p-3 text-sm">
                <p className="font-medium">Decision comment</p>
                <p className="mt-1 leading-6 text-muted-foreground">
                  {step.approvalComment.body}
                </p>
              </div>
            ) : null}
          </div>
        </li>
      ))}
    </ol>
  );
}
