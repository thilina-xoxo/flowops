"use client";

import { useState, useTransition } from "react";
import { CheckCircle2, XCircle } from "lucide-react";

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
    <div className="grid gap-3 rounded-lg border bg-muted/30 p-3">
      <div className="grid gap-2">
        <Label htmlFor={`${stepId}-approval-comment`}>Approval comment</Label>
        <Textarea
          id={`${stepId}-approval-comment`}
          value={comment}
          onChange={(event) => setComment(event.target.value)}
          placeholder="Optional context for approving this invoice"
          rows={2}
          maxLength={1000}
        />
      </div>
      <div className="grid gap-2">
        <Label htmlFor={`${stepId}-rejection-reason`}>Rejection reason</Label>
        <Textarea
          id={`${stepId}-rejection-reason`}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          placeholder="Required when rejecting this invoice"
          rows={2}
          maxLength={1000}
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="button" disabled={isPending} onClick={() => setDecision("approve")}>
          <CheckCircle2 />
          Approve Invoice
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={isPending}
          onClick={() => setDecision("reject")}
        >
          <XCircle />
          Reject Invoice
        </Button>
        <RequestChangesDialog stepId={stepId} />
      </div>
      {decision ? (
        <div className="rounded-lg border bg-background p-3 text-sm">
          <p className="font-medium">
            {decision === "approve" ? "Approve this invoice?" : "Reject this invoice?"}
          </p>
          <p className="mt-1 text-muted-foreground">
            {decision === "approve"
              ? "This will advance the invoice to the next approval stage or approve it for payment."
              : "This will stop the approval flow and mark the invoice as rejected."}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button
              type="button"
              disabled={isPending}
              variant={decision === "reject" ? "destructive" : "default"}
              onClick={decision === "approve" ? approve : reject}
            >
              {isPending ? "Processing..." : "Confirm"}
            </Button>
            <Button
              type="button"
              variant="outline"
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
