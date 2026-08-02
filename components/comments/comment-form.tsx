"use client";

import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { addRequestComment } from "@/lib/comments/actions";

export function CommentForm({
  requestId,
  label = "Add discussion note",
  helperText,
  buttonLabel = "Add note",
}: {
  requestId: string;
  label?: string;
  helperText?: string;
  buttonLabel?: string;
}) {
  const [body, setBody] = useState("");
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function submitComment() {
    setError(null);
    setMessage(null);

    startTransition(async () => {
      const result = await addRequestComment(requestId, { body });

      if (!result.ok) {
        setError(result.message ?? "Could not add discussion note.");
        return;
      }

      setBody("");
      setMessage(result.message ?? "Discussion note added.");
    });
  }

  return (
    <div className="grid min-w-0 gap-3">
      <div className="grid min-w-0 gap-2">
        <Label htmlFor="request-comment">{label}</Label>
        {helperText ? (
          <p id="request-comment-help" className="text-sm text-muted-foreground">
            {helperText}
          </p>
        ) : null}
        <Textarea
          id="request-comment"
          className="w-full max-w-full"
          aria-describedby={helperText ? "request-comment-help" : undefined}
          value={body}
          onChange={(event) => setBody(event.target.value)}
          placeholder="Add a note for this invoice"
          rows={4}
          maxLength={1000}
        />
      </div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Button type="button" onClick={submitComment} disabled={isPending}>
          {isPending ? "Adding..." : buttonLabel}
        </Button>
        <span className="text-sm text-muted-foreground">{body.length}/1000</span>
      </div>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      {message ? <p className="text-sm text-emerald-600">{message}</p> : null}
    </div>
  );
}
