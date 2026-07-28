"use client";

import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
    <div className="grid gap-2">
      <Input
        value={comment}
        onChange={(event) => setComment(event.target.value)}
        placeholder="Optional approval comment"
      />
      <Input
        value={reason}
        onChange={(event) => setReason(event.target.value)}
        placeholder="Required rejection reason"
      />
      <div className="flex flex-wrap gap-2">
        <Button type="button" disabled={isPending} onClick={approve}>
          {isPending ? "Working..." : "Approve"}
        </Button>
        <Button type="button" variant="destructive" disabled={isPending} onClick={reject}>
          {isPending ? "Working..." : "Reject"}
        </Button>
      </div>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
    </div>
  );
}
