"use client";

import { useState, useTransition } from "react";
import { MessageSquareWarning } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { requestChangesForApprovalStep } from "@/lib/approvals/actions";
import {
  changeRequestTypes,
  changeResponseModes,
  correctableRequestFields,
} from "@/lib/validation/change-request";
import { formatStatus } from "@/lib/formatters";

export function RequestChangesDialog({
  stepId,
  triggerLabel = "Request Information",
  triggerVariant = "outline",
}: {
  stepId: string;
  triggerLabel?: string;
  triggerVariant?: "default" | "outline";
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [requestType, setRequestType] = useState("clarification");
  const [responseMode, setResponseMode] = useState("reply_only");
  const [message, setMessage] = useState("");
  const [allowedFields, setAllowedFields] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  function toggleField(field: string) {
    setAllowedFields((current) =>
      current.includes(field)
        ? current.filter((currentField) => currentField !== field)
        : [...current, field]
    );
  }

  function submit() {
    setError(null);
    setSuccess(null);

    startTransition(async () => {
      const result = await requestChangesForApprovalStep(stepId, {
        requestType,
        message,
        responseMode,
        allowedFields,
      });

      if (!result.ok) {
        setError(result.message ?? "Could not request changes.");
        return;
      }

      setSuccess(result.message ?? "Changes requested.");
      setIsOpen(false);
    });
  }

  const allowsFieldEdits =
    responseMode === "edit_selected_fields" || responseMode === "edit_and_attach_documents";

  return (
    <>
      <Button
        type="button"
        variant={triggerVariant}
        className="w-full justify-start"
        disabled={isPending}
        onClick={() => setIsOpen(true)}
      >
        <MessageSquareWarning />
        {triggerLabel}
      </Button>
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="max-w-[calc(100vw-2rem)] sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Request information</DialogTitle>
            <DialogDescription>
              Return this invoice to the Purchasing Officer for clarification, corrections, or
              supporting documents.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor={`${stepId}-change-type`}>Information type</Label>
              <select
                id={`${stepId}-change-type`}
                value={requestType}
                onChange={(event) => setRequestType(event.target.value)}
                className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                {changeRequestTypes.map((type) => (
                  <option key={type} value={type}>
                    {formatStatus(type)}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor={`${stepId}-response-mode`}>Allowed Purchasing Officer response</Label>
              <select
                id={`${stepId}-response-mode`}
                value={responseMode}
                onChange={(event) => setResponseMode(event.target.value)}
                className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                {changeResponseModes.map((mode) => (
                  <option key={mode} value={mode}>
                    {formatStatus(mode)}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor={`${stepId}-change-message`}>Message</Label>
              <Textarea
                id={`${stepId}-change-message`}
                className="w-full max-w-full"
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                rows={4}
                maxLength={1000}
                placeholder="Explain what the Purchasing Officer should provide or correct."
              />
            </div>
            {allowsFieldEdits ? (
              <fieldset className="grid gap-2">
                <legend className="text-sm font-medium">Fields permitted for correction</legend>
                <div className="grid gap-2 sm:grid-cols-2">
                  {correctableRequestFields.map((field) => (
                    <label key={field} className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={allowedFields.includes(field)}
                        onChange={() => toggleField(field)}
                      />
                      {formatStatus(field)}
                    </label>
                  ))}
                </div>
              </fieldset>
            ) : null}
            {error ? <p className="text-sm text-destructive">{error}</p> : null}
            {success ? <p className="text-sm text-emerald-600">{success}</p> : null}
          </div>
          <DialogFooter className="gap-2 sm:gap-2">
            <Button
              type="button"
              variant="outline"
              className="w-full sm:w-auto"
              disabled={isPending}
              onClick={() => setIsOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              className="w-full sm:w-auto"
              disabled={isPending}
              onClick={submit}
            >
              {isPending ? "Requesting..." : "Send request"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
