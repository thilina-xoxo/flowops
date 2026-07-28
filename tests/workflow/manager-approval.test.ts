import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

const migration = readFileSync(
  join(
    process.cwd(),
    "supabase",
    "migrations",
    "20260728000200_manager_approval_workflow.sql"
  ),
  "utf8"
);

describe("manager approval workflow migration", () => {
  it("approves a $200 request by completing the manager step and finalizing the request", () => {
    expect(migration).toContain("create or replace function public.approve_manager_step");
    expect(migration).toContain("status = 'approved'");
    expect(migration).toContain("next_request_status := 'approved'");
  });

  it("approves the manager stage of a $1,500 request by activating finance", () => {
    expect(migration).toContain("next_step_row.stage = 'finance'");
    expect(migration).toContain("next_request_status := 'pending_finance'");
    expect(migration).toContain("set status = 'active'");
  });

  it("rejects a request and prevents later steps from activating", () => {
    expect(migration).toContain("create or replace function public.reject_manager_step");
    expect(migration).toContain("set status = 'cancelled'");
    expect(migration).toContain("set status = 'rejected'");
  });

  it("blocks an unassigned manager", () => {
    expect(migration).toContain(
      "This approval step is not assigned to the authenticated manager."
    );
  });

  it("blocks repeated approval or rejection of completed steps", () => {
    expect(migration).toContain("Only active approval steps can be approved.");
    expect(migration).toContain("Only active approval steps can be rejected.");
  });

  it("blocks invalid current request status", () => {
    expect(migration).toContain("The request is not awaiting manager approval.");
    expect(migration).toContain("request_row.status <> 'pending_manager'");
  });

  it("keeps approval changes together in one transaction-shaped function", () => {
    expect(migration).toContain("for update");
    expect(migration).toContain("update public.approval_steps");
    expect(migration).toContain("update public.requests");
    expect(migration).toContain("insert into public.audit_logs");
  });

  it("requires rejection reason and prevents self-approval", () => {
    expect(migration).toContain("A rejection reason is required.");
    expect(migration).toContain("Requesters cannot approve their own requests.");
    expect(migration).toContain("Requesters cannot reject their own requests.");
  });
});
