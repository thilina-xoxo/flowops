"use client";

import Link from "next/link";
import { useState, useTransition } from "react";

import { Button, buttonVariants } from "@/components/ui/button";
import {
  deleteDraftRequest,
  submitExistingDraftRequest,
} from "@/lib/requests/actions";
import { cn } from "@/lib/utils";

export function RequestDetailActions({ requestId }: { requestId: string }) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function submitDraft() {
    setError(null);
    startTransition(async () => {
      const result = await submitExistingDraftRequest(requestId);

      if (!result.ok) {
        setError(result.message ?? "Could not submit invoice.");
      }
    });
  }

  function deleteDraft() {
    setError(null);
    startTransition(async () => {
      try {
        await deleteDraftRequest(requestId);
      } catch (deleteError) {
        setError(
          deleteError instanceof Error
            ? deleteError.message
            : "Could not delete invoice draft."
        );
      }
    });
  }

  return (
    <div className="grid gap-3">
      <div className="flex flex-col gap-2 sm:flex-row">
        <Link
          href={`/requests/${requestId}/edit`}
          className={cn(buttonVariants({ variant: "outline" }))}
        >
          Edit invoice draft
        </Link>
        <Button type="button" disabled={isPending} onClick={submitDraft}>
          {isPending ? "Submitting..." : "Submit for Approval"}
        </Button>
        <Button
          type="button"
          variant="destructive"
          disabled={isPending}
          onClick={deleteDraft}
        >
          {isPending ? "Deleting..." : "Delete draft"}
        </Button>
      </div>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
    </div>
  );
}
