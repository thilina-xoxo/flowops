"use client";

import { useState, useTransition } from "react";
import { CheckCircle2, MessageSquareWarning, XCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { RequestChangesDialog } from "@/components/approvals/request-changes-dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  approveDirectorStep,
  approveFinanceStep,
  approveManagerStep,
  rejectDirectorStep,
  rejectFinanceStep,
  rejectManagerStep,
} from "@/lib/approvals/actions";

type ApprovalStage = "manager" | "finance" | "director";

export function ManagerApprovalActions({
  stepId,
  stage = "manager",
}: {
  stepId: string;
  stage?: ApprovalStage;
}) {
  const [isPending, startTransition] = useTransition();
  const [comment, setComment] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [decision, setDecision] = useState<"approve" | "reject" | null>(null);
  const [mode, setMode] = useState<"approve" | "reject" | "information" | null>(null);

  function approve() {
    setError(null);
    startTransition(async () => {
      const result =
        stage === "director"
          ? await approveDirectorStep(stepId, { comment })
          : stage === "finance"
          ? await approveFinanceStep(stepId, { comment })
          : await approveManagerStep(stepId, { comment });

      if (!result.ok) {
        setError(result.message ?? "Could not approve request.");
      }
    });
  }

  function reject() {
    setError(null);
    startTransition(async () => {
      const result =
        stage === "director"
          ? await rejectDirectorStep(stepId, { reason })
          : stage === "finance"
          ? await rejectFinanceStep(stepId, { reason })
          : await rejectManagerStep(stepId, { reason });

      if (!result.ok) {
        setError(result.message ?? "Could not reject request.");
      }
    });
  }

  return (
    <div className="grid min-w-0 max-w-full gap-4 rounded-lg border bg-background p-4 shadow-none">
      <div>
        <p className="text-base font-semibold">Decision required</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Assigned to you for {getStageLabel(stage)}.
        </p>
      </div>

      {mode ? null : (
        <div className="grid gap-2">
          <Button
            type="button"
            className="w-full justify-start"
            disabled={isPending}
            onClick={() => {
              setError(null);
              setDecision(null);
              setMode("approve");
            }}
          >
            <CheckCircle2 />
            Approve Invoice
          </Button>
          <Button
            type="button"
            variant="outline"
            className="w-full justify-start"
            disabled={isPending}
            onClick={() => {
              setError(null);
              setDecision(null);
              setMode("information");
            }}
          >
            <MessageSquareWarning />
            Request Information
          </Button>
          <Button
            type="button"
            variant="destructive"
            className="w-full justify-start"
            disabled={isPending}
            onClick={() => {
              setError(null);
              setDecision(null);
              setMode("reject");
            }}
          >
            <XCircle />
            Reject Invoice
          </Button>
        </div>
      )}

      {mode === "approve" ? (
        <div className="grid min-w-0 gap-3 rounded-lg border bg-muted/20 p-4">
          <Label htmlFor={`${stepId}-approval-comment`}>Approval comment</Label>
          <p className="text-sm text-muted-foreground">
            Add optional context for the next approval stage.
          </p>
          <Textarea
            id={`${stepId}-approval-comment`}
            className="w-full max-w-full"
            value={comment}
            onChange={(event) => setComment(event.target.value)}
            placeholder="Optional approval context"
            rows={4}
            maxLength={1000}
          />
          <div className="grid gap-2 sm:grid-cols-2">
            <Button
              type="button"
              className="w-full"
              disabled={isPending}
              onClick={() => setDecision("approve")}
            >
              Confirm Approval
            </Button>
            <Button
              type="button"
              variant="outline"
              className="w-full"
              disabled={isPending}
              onClick={() => {
                setDecision(null);
                setMode(null);
              }}
            >
              Cancel
            </Button>
          </div>
        </div>
      ) : null}

      {mode === "reject" ? (
        <div className="grid min-w-0 gap-3 rounded-lg border bg-muted/20 p-4">
          <Label htmlFor={`${stepId}-rejection-reason`}>Rejection reason</Label>
          <p className="text-sm text-muted-foreground">
            Explain why this invoice cannot proceed.
          </p>
          <Textarea
            id={`${stepId}-rejection-reason`}
            className="w-full max-w-full"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder="Enter the required rejection reason"
            rows={4}
            maxLength={1000}
          />
          <div className="grid gap-2 sm:grid-cols-2">
            <Button
              type="button"
              variant="destructive"
              className="w-full"
              disabled={isPending}
              onClick={() => setDecision("reject")}
            >
              Confirm Rejection
            </Button>
            <Button
              type="button"
              variant="outline"
              className="w-full"
              disabled={isPending}
              onClick={() => {
                setDecision(null);
                setMode(null);
              }}
            >
              Cancel
            </Button>
          </div>
        </div>
      ) : null}

      {mode === "information" ? (
        <div className="grid min-w-0 gap-3 rounded-lg border bg-muted/20 p-4">
          <RequestChangesDialog
            stepId={stepId}
            triggerLabel="Request Information"
            triggerVariant="default"
          />
          <Button
            type="button"
            variant="outline"
            className="w-full"
            disabled={isPending}
            onClick={() => setMode(null)}
          >
            Cancel
          </Button>
        </div>
      ) : null}

      {decision ? (
        <div className="min-w-0 rounded-lg border bg-muted/30 p-3 text-sm">
          <p className="font-medium">
            {decision === "approve" ? "Approve this invoice?" : "Reject this invoice?"}
          </p>
          <p className="mt-1 text-muted-foreground">
            {decision === "approve"
              ? "This will advance the invoice to the next approval stage or approve it for payment."
              : "This will stop the approval flow and mark the invoice as rejected."}
          </p>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            <Button
              type="button"
              size="sm"
              className="w-full"
              disabled={isPending}
              variant={decision === "reject" ? "destructive" : "default"}
              onClick={decision === "approve" ? approve : reject}
            >
              {isPending ? "Processing..." : decision === "approve" ? "Confirm approval" : "Confirm rejection"}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="w-full"
              disabled={isPending}
              onClick={() => setDecision(null)}
            >
              Cancel
            </Button>
          </div>
        </div>
      ) : null}
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
    </div>
  );
}

function getStageLabel(stage: ApprovalStage) {
  if (stage === "manager") return "Manager Review";
  if (stage === "finance") return "Finance Review";
  return "Director Approval";
}
