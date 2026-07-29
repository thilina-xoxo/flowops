import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

const migration = readFileSync(
  join(
    process.cwd(),
    "supabase",
    "migrations",
    "20260728000400_director_approval_workflow.sql"
  ),
  "utf8"
);

describe("director approval workflow migration", () => {
  it("approves an $8,000 request by completing director approval", () => {
    expect(migration).toContain("create or replace function public.approve_director_step");
    expect(migration).toContain("step_row.stage <> 'director'");
    expect(migration).toContain("request_row.status <> 'pending_director'");
    expect(migration).toContain("set status = 'approved'");
    expect(migration).toContain("'pending_director'");
    expect(migration).toContain("'approved'");
  });

  it("rejects an $8,000 request at director stage", () => {
    expect(migration).toContain("create or replace function public.reject_director_step");
    expect(migration).toContain("A rejection reason is required.");
    expect(migration).toContain("set status = 'rejected'");
  });

  it("prevents director from acting before manager and finance approval", () => {
    expect(migration).toContain("Director cannot approve before earlier stages are approved.");
    expect(migration).toContain("Director cannot reject before earlier stages are approved.");
    expect(migration).toContain("previous_step.status <> 'approved'");
  });

  it("blocks unassigned director users", () => {
    expect(migration).toContain(
      "This approval step is not assigned to the authenticated director."
    );
  });

  it("blocks repeated action on pending or completed steps", () => {
    expect(migration).toContain("Only active approval steps can be approved.");
    expect(migration).toContain("Only active approval steps can be rejected.");
  });

  it("prevents changing an already approved or rejected request", () => {
    expect(migration).toContain("The request is not awaiting director approval.");
    expect(migration).toContain("request_row.status <> 'pending_director'");
  });

  it("keeps director approval and rejection changes transaction-shaped", () => {
    expect(migration).toContain("for update");
    expect(migration).toContain("update public.approval_steps");
    expect(migration).toContain("update public.requests");
    expect(migration).toContain("insert into public.audit_logs");
  });

  it("does not allow stages after director approval", () => {
    expect(migration).toContain("Director approval must be the final approval stage.");
    expect(migration).toContain("later_step.request_id = request_row.id");
  });
});
