import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

const enumMigration = readFileSync(
  join(
    process.cwd(),
    "supabase",
    "migrations",
    "20260729000100_add_request_changes_enum_values.sql"
  ),
  "utf8"
);

const migration = readFileSync(
  join(
    process.cwd(),
    "supabase",
    "migrations",
    "20260729000200_request_changes_workflow.sql"
  ),
  "utf8"
);

const dashboardPage = readFileSync(
  join(process.cwd(), "app", "(protected)", "dashboard", "page.tsx"),
  "utf8"
);

const requestDetailPage = readFileSync(
  join(process.cwd(), "app", "(protected)", "requests", "[id]", "page.tsx"),
  "utf8"
);

const approvalActions = readFileSync(
  join(process.cwd(), "components", "approvals", "manager-approval-actions.tsx"),
  "utf8"
);

const requestChangesDialog = readFileSync(
  join(process.cwd(), "components", "approvals", "request-changes-dialog.tsx"),
  "utf8"
);

const requestForm = readFileSync(
  join(process.cwd(), "components", "requests", "request-form.tsx"),
  "utf8"
);

const changeRequestValidation = readFileSync(
  join(process.cwd(), "lib", "validation", "change-request.ts"),
  "utf8"
);

const changeRequestPanel = readFileSync(
  join(process.cwd(), "components", "requests", "change-request-panel.tsx"),
  "utf8"
);

const requestData = readFileSync(
  join(process.cwd(), "lib", "data", "requests.ts"),
  "utf8"
);

const notificationsMenu = readFileSync(
  join(process.cwd(), "components", "notifications", "notifications-menu.tsx"),
  "utf8"
);

const invoiceFormOptions = readFileSync(
  join(process.cwd(), "lib", "invoice-form-options.ts"),
  "utf8"
);

describe("request changes and employee response workflow", () => {
  it("replaces employee approval workload wording with employee attention wording", () => {
    expect(dashboardPage).toContain("Invoices requiring your attention");
    expect(dashboardPage).toContain("You&apos;re all caught up");
    expect(dashboardPage).toContain(
      "No invoices currently require additional information or updates from you."
    );
  });

  it("lets assigned reviewers request clarification, documents, corrections, or other info", () => {
    expect(approvalActions).toContain("RequestChangesDialog");
    expect(requestChangesDialog).toContain("Request Information");
    expect(changeRequestValidation).toContain("clarification");
    expect(changeRequestValidation).toContain("supporting_document");
    expect(changeRequestValidation).toContain("correct_request_details");
    expect(changeRequestValidation).toContain("additional_information");
  });

  it("separates document-only requests from field edits plus documents", () => {
    expect(requestChangesDialog).toContain("Upload supporting documents only");
    expect(requestChangesDialog).toContain("Correct selected fields and upload documents");
    expect(requestChangesDialog).toContain(
      "No field edits are enabled."
    );
    expect(changeRequestPanel).toContain(
      "Field corrections are not enabled for this request."
    );
    expect(changeRequestPanel).toContain(
      "Upload supporting documents and correct only the permitted invoice fields."
    );
    expect(changeRequestPanel).toContain("onAttachmentUploaded={includeUploadedAttachment}");
  });

  it("keeps reviewer correction choices aligned to editable invoice fields", () => {
    expect(requestChangesDialog).toContain('field !== "department"');
    expect(requestChangesDialog).toContain("Invoice title");
    expect(requestChangesDialog).toContain("Business justification");
    expect(requestChangesDialog).toContain("Invoice amount");
    expect(requestChangesDialog).toContain("Payment due date");
    expect(requestChangesDialog).toContain("Invoice category");
    expect(requestChangesDialog).toContain("Cost centre");
    expect(requestChangesDialog).toContain("Invoice number");
  });

  it("keeps correction fields compatible with invoice creation inputs", () => {
    expect(requestForm).toContain("costCenterOptions");
    expect(requestForm).toContain("departmentOptions");
    expect(requestForm).toContain("generateInvoiceNumber");
    expect(changeRequestPanel).toContain("costCenterOptions");
    expect(changeRequestPanel).toContain("categoryOptions");
    expect(changeRequestPanel).toContain("generateInvoiceNumber");
    expect(invoiceFormOptions).toContain("HAM-110 Port Agency Hamburg");
    expect(invoiceFormOptions).toContain("INV-${year}-${numericPart}");
  });

  it("creates the request changes data model and employee notifications", () => {
    expect(migration).toContain("create table public.change_requests");
    expect(migration).toContain("create table public.notifications");
    expect(migration).toContain("recipient_id");
    expect(migration).toContain("read_at");
    expect(migration).toContain("change_request_id");
  });

  it("moves the request into awaiting employee response and pauses the active step", () => {
    expect(enumMigration).toContain("'awaiting_employee_response'");
    expect(enumMigration).toContain("'changes_requested'");
    expect(migration).toContain("'awaiting_employee_response'");
    expect(migration).toContain("'changes_requested'");
    expect(migration).toContain("set status = 'changes_requested'");
    expect(migration).toContain("set status = 'awaiting_employee_response'");
  });

  it("prevents unrelated users and spoofed actors through RLS and RPC checks", () => {
    expect(migration).toContain("requested_by = auth.uid()");
    expect(migration).toContain("requested_from = auth.uid()");
    expect(migration).toContain("step_row.assigned_approver_id <> actor_profile.id");
    expect(migration).toContain("change_row.requested_from <> actor_profile.id");
  });

  it("keeps later stages inactive while employee response is pending", () => {
    expect(migration).toContain("Later approval stages cannot be active");
    expect(migration).toContain("later_step.step_order > step_row.step_order");
    expect(migration).toContain("later_step.status = 'active'");
  });

  it("allows employee response and returns non-material changes to the requesting stage", () => {
    expect(migration).toContain("create or replace function public.submit_employee_change_response");
    expect(migration).toContain("request_returned_to_reviewer");
    expect(migration).toContain("set status = 'active'");
    expect(migration).toContain("public.request_status_for_stage(change_row.requested_stage)");
  });

  it("links requested response attachments without allowing unsupported modes", () => {
    expect(migration).toContain("create table public.change_request_attachments");
    expect(migration).toContain("Attachments are not permitted for this response.");
    expect(changeRequestPanel).toContain("Response attachments");
    expect(changeRequestPanel).toContain("attachmentIds");
  });

  it("rejects unapproved field edits and repeated employee responses", () => {
    expect(migration).toContain("One or more corrected fields were not approved by the reviewer.");
    expect(migration).toContain("This change request has already been answered.");
    expect(migration).toContain("Field corrections are not permitted for this response.");
  });

  it("restarts approval from Manager when material fields change", () => {
    expect(migration).toContain("workflow_restarted_due_to_material_change");
    expect(migration).toContain("material_changed := true");
    expect(migration).toContain("public.resolve_approver_for_stage(stage_value, actor_profile)");
    expect(migration).toContain("case when step_index = 1 then 'active'");
  });

  it("records all required audit events and reviewer notifications", () => {
    expect(migration).toContain("'changes_requested'");
    expect(migration).toContain("'employee_response_submitted'");
    expect(migration).toContain("'request_returned_to_reviewer'");
    expect(migration).toContain("'workflow_restarted_due_to_material_change'");
    expect(migration).toContain("'Employee response submitted'");
  });

  it("loads employee attention, request panel, and notification data for the UI", () => {
    expect(requestData).toContain("getMyAttentionRequests");
    expect(requestData).toContain("activeChangeRequest");
    expect(changeRequestPanel).toContain("Additional information required");
    expect(notificationsMenu).toContain("markNotificationRead");
  });

  it("shows submitted additional-information responses and documents to reviewers", () => {
    expect(requestData).toContain("change_request_attachments");
    expect(requestData).toContain("response_message");
    expect(requestData).toContain("responded_at");
    expect(requestData).toContain("changeRequests:");
    expect(requestDetailPage).toContain("Additional information responses");
    expect(requestDetailPage).toContain("Use Invoice documents below to download files.");
    expect(requestDetailPage).toContain("Invoice documents");
  });
});
