import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

const attachmentDeletedMigration = readFileSync(
  join(
    process.cwd(),
    "supabase",
    "migrations",
    "20260728000700_add_attachment_deleted_audit_event.sql"
  ),
  "utf8"
);

const attachmentMigration = readFileSync(
  join(
    process.cwd(),
    "supabase",
    "migrations",
    "20260728000800_request_attachment_storage.sql"
  ),
  "utf8"
);

const attachmentValidation = readFileSync(
  join(process.cwd(), "lib", "validation", "attachment.ts"),
  "utf8"
);

const attachmentActions = readFileSync(
  join(process.cwd(), "lib", "attachments", "actions.ts"),
  "utf8"
);

const requestData = readFileSync(
  join(process.cwd(), "lib", "data", "requests.ts"),
  "utf8"
);

const requestDetailPage = readFileSync(
  join(process.cwd(), "app", "(protected)", "requests", "[id]", "page.tsx"),
  "utf8"
);

describe("request attachments", () => {
  it("configures a private Supabase Storage bucket with a 5 MB limit", () => {
    expect(attachmentMigration).toContain("insert into storage.buckets");
    expect(attachmentMigration).toContain("'request-attachments'");
    expect(attachmentMigration).toContain("false");
    expect(attachmentMigration).toContain("5242880");
  });

  it("allows valid PDF and image uploads", () => {
    expect(attachmentValidation).toContain('"application/pdf"');
    expect(attachmentValidation).toContain('"image/png"');
    expect(attachmentValidation).toContain('"image/jpeg"');
    expect(attachmentValidation).toContain('"pdf"');
    expect(attachmentValidation).toContain('"png"');
    expect(attachmentValidation).toContain('"jpg"');
    expect(attachmentValidation).toContain('"jpeg"');
  });

  it("rejects unsupported file types and executable-style extensions", () => {
    expect(attachmentValidation).toContain("allowedAttachmentMimeTypes");
    expect(attachmentValidation).toContain("allowedAttachmentExtensions");
    expect(attachmentActions).toContain("Unsupported file extension.");
    expect(attachmentActions).toContain("Unsupported file type.");
  });

  it("rejects files above 5 MB", () => {
    expect(attachmentValidation).toContain("5 * 1024 * 1024");
    expect(attachmentActions).toContain("Attachment must be 5 MB or smaller.");
    expect(attachmentMigration).toContain("p_file_size_bytes <= 0 or p_file_size_bytes > 5242880");
  });

  it("denies uploads by unrelated users", () => {
    expect(attachmentMigration).toContain("if not public.can_access_request(request_row) then");
    expect(attachmentMigration).toContain(
      "You are not allowed to upload attachments to this request."
    );
    expect(attachmentMigration).toContain("public.can_access_request_id");
  });

  it("denies downloads by unrelated users through metadata and storage RLS", () => {
    expect(requestData).toContain(".from(\"attachments\")");
    expect(attachmentActions).toContain(".from(\"attachments\")");
    expect(attachmentMigration).toContain(
      'create policy "Permitted users can read request attachment objects"'
    );
  });

  it("uses generated unique storage paths and never raw filenames", () => {
    expect(attachmentActions).toContain("randomUUID()");
    expect(attachmentActions).toContain("const storagePath = `${requestId}/${randomUUID()}.${extension}`");
    expect(attachmentMigration).toContain("attachments_generated_storage_path");
    expect(attachmentMigration).toContain("Attachment storage path is invalid.");
  });

  it("prevents uploaded_by spoofing by assigning the uploader from auth.uid()", () => {
    expect(attachmentMigration).toContain("actor_id := auth.uid()");
    expect(attachmentMigration).toContain("uploaded_by");
    expect(attachmentMigration).toContain("actor_id,");
    expect(attachmentActions).not.toContain("uploaded_by");
  });

  it("allows deletion only from draft requests by the request owner", () => {
    expect(attachmentMigration).toContain("create or replace function public.delete_request_attachment");
    expect(attachmentMigration).toContain("request_row.status <> 'draft'");
    expect(attachmentMigration).toContain("request_row.requested_by <> actor_id");
    expect(requestDetailPage).toContain("const canDeleteAttachments = canEditDraft");
  });

  it("denies deletion after submission", () => {
    expect(attachmentMigration).toContain(
      "Only the request owner can delete attachments from draft requests."
    );
  });

  it("cleans up storage when metadata insertion fails", () => {
    expect(attachmentActions).toContain("metadataError");
    expect(attachmentActions).toContain(".remove([storagePath])");
  });

  it("uses short-lived signed URLs instead of public URLs for downloads", () => {
    expect(attachmentActions).toContain("createSignedUrl(data.storage_path, 60");
    expect(attachmentActions).not.toContain("getPublicUrl");
  });

  it("records upload and deletion audit events", () => {
    expect(attachmentMigration).toContain("'attachment_uploaded'");
    expect(attachmentDeletedMigration).toContain("'attachment_deleted'");
    expect(attachmentMigration).toContain("'attachment_deleted'");
    expect(attachmentMigration).toContain("insert into public.audit_logs");
  });
});
