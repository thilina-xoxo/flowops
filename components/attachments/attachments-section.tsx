"use client";

import { useRef, useState, useTransition } from "react";
import { Download, FileText, Trash2, Upload } from "lucide-react";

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
  canUpload = true,
  onAttachmentUploaded,
}: {
  requestId: string;
  attachments: AttachmentListItem[];
  canDelete: boolean;
  canUpload?: boolean;
  onAttachmentUploaded?: (attachmentId: string) => void;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [deleteCandidate, setDeleteCandidate] = useState<string | null>(null);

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
        setError(result.message ?? "Could not upload document.");
        return;
      }

      currentForm.reset();
      if (result.attachmentId) {
        onAttachmentUploaded?.(result.attachmentId);
      }
      setMessage(result.message ?? "Document uploaded.");
    });
  }

  function deleteAttachment(attachmentId: string) {
    setError(null);
    setMessage(null);

    startTransition(async () => {
      const result = await deleteRequestAttachment(attachmentId);

      if (!result.ok) {
        setError(result.message ?? "Could not delete document.");
        return;
      }

      setDeleteCandidate(null);
      setMessage(result.message ?? "Document deleted.");
    });
  }

  return (
    <div className="grid gap-5">
      {canUpload ? (
        <form ref={formRef} className="grid gap-3">
          <div className="grid gap-2">
            <Label htmlFor="request-attachment">Upload invoice document</Label>
            <label
              htmlFor="request-attachment"
              className="grid cursor-pointer place-items-center rounded-lg border border-dashed bg-muted/30 px-4 py-6 text-center hover:bg-muted/50"
            >
              <Upload className="mb-2 size-5 text-muted-foreground" aria-hidden="true" />
              <span className="text-sm font-medium">Choose a file or drop it here</span>
              <span className="mt-1 text-xs text-muted-foreground">
                Documents stay private to permitted invoice participants.
              </span>
            </label>
            <input
              id="request-attachment"
              name="attachment"
              type="file"
              accept=".pdf,.png,.jpg,.jpeg,.doc,.docx,application/pdf,image/png,image/jpeg,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              className="sr-only"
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
      ) : null}

      {attachments.length ? (
        <ol className="grid gap-3">
          {attachments.map((attachment) => (
            <li
              key={attachment.id}
              className="flex flex-col gap-3 rounded-lg border p-3 text-sm sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <div className="flex min-w-0 items-center gap-2">
                  <FileText className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                  <p className="truncate font-medium">{attachment.originalFilename}</p>
                </div>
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
                  deleteCandidate === attachment.id ? (
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        variant="destructive"
                        disabled={isPending}
                        onClick={() => deleteAttachment(attachment.id)}
                      >
                        Remove file
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        disabled={isPending}
                        onClick={() => setDeleteCandidate(null)}
                      >
                        Keep file
                      </Button>
                    </div>
                  ) : (
                    <Button
                      type="button"
                      variant="outline"
                      disabled={isPending}
                      onClick={() => setDeleteCandidate(attachment.id)}
                    >
                      <Trash2 />
                      Delete
                    </Button>
                  )
                ) : null}
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <p className="text-sm text-muted-foreground">No invoice documents yet.</p>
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
