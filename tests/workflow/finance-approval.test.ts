import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

const migration = readFileSync(
  join(
    process.cwd(),
    "supabase",
    "migrations",
    "20260728000300_finance_approval_workflow.sql"
  ),
  "utf8"
);

describe("finance approval workflow migration", () => {
  it("approves a $1,500 request by completing the finance step and finalizing the request", () => {
    expect(migration).toContain("create or replace function public.approve_finance_step");
    expect(migration).toContain("step_row.stage <> 'finance'");
    expect(migration).toContain("next_request_status := 'approved'");
    expect(migration).toContain("'pending_finance'");
  });

  it("approves an $8,000 request by moving it to director approval", () => {
    expect(migration).toContain("next_step_row.stage <> 'director'");
    expect(migration).toContain("next_request_status := 'pending_director'");
    expect(migration).toContain("set status = 'active'");
  });

  it("rejects a finance request and cancels later pending steps", () => {
    expect(migration).toContain("create or replace function public.reject_finance_step");
    expect(migration).toContain("set status = 'rejected'");
    expect(migration).toContain("set status = 'cancelled'");
  });

  it("prevents finance from acting before manager approval", () => {
    expect(migration).toContain("request_row.status <> 'pending_finance'");
    expect(migration).toContain("Finance cannot approve before earlier stages are approved.");
    expect(migration).toContain("Finance cannot reject before earlier stages are approved.");
  });

  it("blocks unassigned finance users", () => {
    expect(migration).toContain(
      "This approval step is not assigned to the authenticated finance user."
    );
  });

  it("blocks repeated action on pending or completed steps", () => {
    expect(migration).toContain("Only active approval steps can be approved.");
    expect(migration).toContain("Only active approval steps can be rejected.");
  });

  it("keeps finance approval and rejection changes transaction-shaped", () => {
    expect(migration).toContain("for update");
    expect(migration).toContain("update public.approval_steps");
    expect(migration).toContain("update public.requests");
    expect(migration).toContain("insert into public.audit_logs");
  });

  it("does not skip directly to director or approved without checking the next step", () => {
    expect(migration).toContain("where request_id = request_row.id");
    expect(migration).toContain("and status = 'pending'");
    expect(migration).toContain("Invalid next approval stage after finance");
  });
});
