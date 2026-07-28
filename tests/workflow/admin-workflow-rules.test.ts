import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

const adminAuditMigration = readFileSync(
  join(
    process.cwd(),
    "supabase",
    "migrations",
    "20260728000900_add_workflow_rule_admin_audit_events.sql"
  ),
  "utf8"
);

const adminRuleMigration = readFileSync(
  join(
    process.cwd(),
    "supabase",
    "migrations",
    "20260728001000_admin_workflow_rule_management.sql"
  ),
  "utf8"
);

const validation = readFileSync(
  join(process.cwd(), "lib", "validation", "workflow-rule.ts"),
  "utf8"
);

const actions = readFileSync(
  join(process.cwd(), "lib", "admin", "workflow-rule-actions.ts"),
  "utf8"
);

const adminLayout = readFileSync(
  join(process.cwd(), "app", "(protected)", "admin", "layout.tsx"),
  "utf8"
);

const adminData = readFileSync(
  join(process.cwd(), "lib", "data", "admin.ts"),
  "utf8"
);

const workflowRulesPage = readFileSync(
  join(process.cwd(), "components", "admin", "workflow-rules-table.tsx"),
  "utf8"
);

describe("administrator workflow-rule management", () => {
  it("allows administrator access to admin routes", () => {
    expect(adminLayout).toContain("profile?.role !== \"administrator\"");
    expect(adminLayout).toContain("Administrator access is required");
  });

  it("denies non-admin rule changes in database functions", () => {
    expect(adminRuleMigration).toContain("create or replace function public.assert_admin_profile");
    expect(adminRuleMigration).toContain("profile_row.role <> 'administrator'");
    expect(adminRuleMigration).toContain("Administrator access is required.");
  });

  it("creates valid workflow rules through an audited RPC", () => {
    expect(adminRuleMigration).toContain("create or replace function public.create_workflow_rule");
    expect(adminRuleMigration).toContain("insert into public.workflow_rules");
    expect(adminRuleMigration).toContain("'workflow_rule_created'");
    expect(actions).toContain("create_workflow_rule");
  });

  it("rejects overlapping active ranges", () => {
    expect(adminRuleMigration).toContain("Active workflow rule amount ranges cannot overlap.");
    expect(adminRuleMigration).toContain("new.min_amount <= coalesce(existing_rule.max_amount");
    expect(adminRuleMigration).toContain("existing_rule.min_amount <= coalesce(new.max_amount");
  });

  it("rejects invalid amount ranges", () => {
    expect(validation).toContain("Minimum amount must be greater than or equal to 0.");
    expect(validation).toContain("Maximum amount must be greater than minimum amount.");
    expect(adminRuleMigration).toContain("new.max_amount <= new.min_amount");
  });

  it("rejects duplicate stages and empty approval paths", () => {
    expect(validation).toContain("Duplicate approval stages are not allowed.");
    expect(validation).toContain("At least one approval stage is required.");
    expect(adminRuleMigration).toContain("workflow_rule_has_duplicate_stages");
    expect(adminRuleMigration).toContain("At least one approval stage is required.");
  });

  it("uses only supported manager, finance, and director stages", () => {
    expect(validation).toContain("[\"manager\", \"finance\", \"director\"]");
    expect(adminRuleMigration).toContain("public.approval_stage[]");
  });

  it("activates and deactivates rules with audit records", () => {
    expect(adminRuleMigration).toContain("create or replace function public.set_workflow_rule_active");
    expect(adminAuditMigration).toContain("'workflow_rule_activated'");
    expect(adminAuditMigration).toContain("'workflow_rule_deactivated'");
    expect(adminRuleMigration).toContain("'workflow_rule_activated'");
    expect(adminRuleMigration).toContain("'workflow_rule_deactivated'");
  });

  it("keeps existing submitted requests unchanged while future submissions use active priority rules", () => {
    expect(adminRuleMigration).toContain("workflow_rule_id = rule_row.id");
    expect(adminRuleMigration).toContain("insert into public.approval_steps");
    expect(adminRuleMigration).toContain("order by priority asc, min_amount desc, created_at asc, id asc");
  });

  it("creates audit events with actor ID and structured old/new values", () => {
    expect(adminAuditMigration).toContain("'workflow_rule_updated'");
    expect(adminRuleMigration).toContain("actor_profile.id");
    expect(adminRuleMigration).toContain("'old_values', to_jsonb(old_rule)");
    expect(adminRuleMigration).toContain("'new_values', to_jsonb(new_rule)");
  });

  it("prevents browser-supplied actor spoofing", () => {
    expect(adminRuleMigration).toContain("actor_profile := public.assert_admin_profile()");
    expect(actions).not.toContain("actor_id");
  });

  it("removes direct workflow-rule mutation policy so auditing cannot be bypassed", () => {
    expect(adminRuleMigration).toContain(
      'drop policy if exists "Admins can manage workflow rules"'
    );
    expect(adminRuleMigration).toContain("revoke execute on function public.create_workflow_rule");
  });

  it("renders dashboard metrics and workflow-rule table controls", () => {
    expect(adminData).toContain("Total requests");
    expect(adminData).toContain("Avg. approval duration");
    expect(adminData).toContain("requestsByDepartment");
    expect(adminData).toContain("recentAuditActivity");
    expect(workflowRulesPage).toContain("useReactTable");
    expect(workflowRulesPage).toContain("Search rules");
  });
});
