"use client";

import { useRef, useState, useTransition } from "react";
import { Download, Trash2, Upload } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  deleteRequestAttachment,
  downloadRequestAttachment,
  uploadRequestAttachment,
} from "@/lib/attachments/actions";
import { formatDate } from "@/lib/formatters";

type AttachmentListItem = {
  id: string;
  originalFilename: string;
  mimeType: string;
  fileSizeBytes: number;
  createdAt: string;
  uploaderName: string | null;
};

export function AttachmentsSection({
  requestId,
  attachments,
  canDelete,
}: {
  requestId: string;
  attachments: AttachmentListItem[];
  canDelete: boolean;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function uploadAttachment() {
    const currentForm = formRef.current;

    if (!currentForm) {
      return;
    }

    setError(null);
    setMessage(null);

    startTransition(async () => {
      const result = await uploadRequestAttachment(requestId, new FormData(currentForm));

      if (!result.ok) {
        setError(result.message ?? "Could not upload attachment.");
        return;
      }

      currentForm.reset();
      setMessage(result.message ?? "Attachment uploaded.");
    });
  }

  function deleteAttachment(attachmentId: string) {
    setError(null);
    setMessage(null);

    startTransition(async () => {
      const result = await deleteRequestAttachment(attachmentId);

      if (!result.ok) {
        setError(result.message ?? "Could not delete attachment.");
        return;
      }

      setMessage(result.message ?? "Attachment deleted.");
    });
  }

  return (
    <div className="grid gap-5">
      <form ref={formRef} className="grid gap-3">
        <div className="grid gap-2">
          <Label htmlFor="request-attachment">Upload attachment</Label>
          <input
            id="request-attachment"
            name="attachment"
            type="file"
            accept=".pdf,.png,.jpg,.jpeg,.doc,.docx,application/pdf,image/png,image/jpeg,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            className="block w-full rounded-lg border border-input bg-background px-3 py-2 text-sm file:mr-3 file:rounded-md file:border-0 file:bg-secondary file:px-3 file:py-1.5 file:text-sm file:font-medium"
          />
          <p className="text-sm text-muted-foreground">
            PDF, PNG, JPG, JPEG, DOC, or DOCX. Maximum size 5 MB.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button type="button" onClick={uploadAttachment} disabled={isPending}>
            <Upload />
            {isPending ? "Uploading..." : "Upload"}
          </Button>
        </div>
        {error ? <p className="text-sm text-destructive">{error}</p> : null}
        {message ? <p className="text-sm text-emerald-600">{message}</p> : null}
      </form>

      {attachments.length ? (
        <ol className="grid gap-3">
          {attachments.map((attachment) => (
            <li
              key={attachment.id}
              className="flex flex-col gap-3 rounded-lg border p-3 text-sm sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <p className="truncate font-medium">{attachment.originalFilename}</p>
                <p className="text-muted-foreground">
                  {formatFileSize(attachment.fileSizeBytes)} · {attachment.mimeType}
                </p>
                <p className="text-xs text-muted-foreground">
                  Uploaded by {attachment.uploaderName ?? "Unknown"} on{" "}
                  {formatDate(attachment.createdAt)}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <form action={downloadRequestAttachment.bind(null, attachment.id)}>
                  <Button type="submit" variant="outline">
                    <Download />
                    Download
                  </Button>
                </form>
                {canDelete ? (
                  <Button
                    type="button"
                    variant="destructive"
                    disabled={isPending}
                    onClick={() => deleteAttachment(attachment.id)}
                  >
                    <Trash2 />
                    Delete
                  </Button>
                ) : null}
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <p className="text-sm text-muted-foreground">No attachments yet.</p>
      )}
    </div>
  );
}

function formatFileSize(bytes: number) {
  if (bytes < 1024) {
    return `${bytes} B`;
  }

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
