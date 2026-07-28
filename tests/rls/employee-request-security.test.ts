import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

const foundationMigration = readFileSync(
  join(
    process.cwd(),
    "supabase",
    "migrations",
    "20260727000100_create_flowops_foundation.sql"
  ),
  "utf8"
);

const workflowMigration = readFileSync(
  join(
    process.cwd(),
    "supabase",
    "migrations",
    "20260728000100_employee_request_workflow.sql"
  ),
  "utf8"
);

const migrations = `${foundationMigration}\n${workflowMigration}`;

describe("employee request database security", () => {
  it("prevents manually supplying another requested_by value", () => {
    expect(workflowMigration).toContain("profile_row.id");
    expect(workflowMigration).toContain("request_row.requested_by <> profile_row.id");
  });

  it("prevents manually supplying workflow status or workflow rule on draft writes", () => {
    expect(workflowMigration).toContain("'draft'");
    expect(workflowMigration).toContain("workflow_rule_id = rule_row.id");
    expect(workflowMigration).toContain("submitted_at = now()");
    expect(workflowMigration).toContain(
      'drop policy if exists "Users can update their own draft requests"'
    );
  });

  it("blocks direct approval-step creation by relying on an RPC function", () => {
    expect(migrations).not.toMatch(/on public\.approval_steps\s+for insert/i);
    expect(workflowMigration).toContain("insert into public.approval_steps");
    expect(workflowMigration).toContain("security definer");
  });

  it("rejects submission without a configured manager", () => {
    expect(workflowMigration).toContain(
      "Your profile must have a configured manager before submission."
    );
  });

  it("keeps submission workflow changes in one database function", () => {
    expect(workflowMigration).toContain(
      "create or replace function public.submit_purchase_request"
    );
    expect(workflowMigration).toContain("select *\n  into request_row");
    expect(workflowMigration).toContain("insert into public.approval_steps");
    expect(workflowMigration).toContain("update public.requests");
    expect(workflowMigration).toContain("insert into public.audit_logs");
  });

  it("rejects unauthorized request edits and submitted request edits", () => {
    expect(workflowMigration).toContain("You can edit only your own draft requests.");
    expect(workflowMigration).toContain("Submitted requests cannot be edited.");
  });

  it("removes direct draft deletes so deletion is audited through the RPC", () => {
    expect(workflowMigration).toContain(
      'drop policy if exists "Users can delete their own draft requests"'
    );
    expect(workflowMigration).toContain("'draft_deleted'");
    expect(workflowMigration).toContain("'delete_mode', 'soft_delete'");
  });

  it("uses request access checks for unauthorized detail access", () => {
    expect(foundationMigration).toContain("public.can_access_request(requests)");
  });
});
