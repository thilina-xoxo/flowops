"use client";

import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { addRequestComment } from "@/lib/comments/actions";

export function CommentForm({ requestId }: { requestId: string }) {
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
    <div className="grid gap-3">
      <div className="grid gap-2">
        <Label htmlFor="request-comment">Add discussion note</Label>
        <Textarea
          id="request-comment"
          value={body}
          onChange={(event) => setBody(event.target.value)}
          placeholder="Add a note for this invoice"
          rows={4}
          maxLength={1000}
        />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" onClick={submitComment} disabled={isPending}>
          {isPending ? "Adding..." : "Add note"}
        </Button>
        <span className="text-sm text-muted-foreground">{body.length}/1000</span>
      </div>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      {message ? <p className="text-sm text-emerald-600">{message}</p> : null}
    </div>
  );
}
