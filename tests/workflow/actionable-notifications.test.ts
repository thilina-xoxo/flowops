import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

const migration = readFileSync(
  join(
    process.cwd(),
    "supabase",
    "migrations",
    "20260729000300_actionable_approval_notifications.sql"
  ),
  "utf8"
);

const completionMigration = readFileSync(
  join(
    process.cwd(),
    "supabase",
    "migrations",
    "20260729000600_complete_actionable_notifications.sql"
  ),
  "utf8"
);

const notificationData = readFileSync(
  join(process.cwd(), "lib", "data", "notifications.ts"),
  "utf8"
);

const approvalActions = readFileSync(
  join(process.cwd(), "lib", "approvals", "actions.ts"),
  "utf8"
);

const changeRequestActions = readFileSync(
  join(process.cwd(), "lib", "change-requests", "actions.ts"),
  "utf8"
);

describe("actionable approval notifications", () => {
  it("creates notifications when approval steps become active", () => {
    expect(migration).toContain("create trigger approval_steps_sync_notifications");
    expect(migration).toContain("new.status = 'active'");
    expect(migration).toContain("'Approval required'");
    expect(migration).toContain("new.assigned_approver_id");
  });

  it("marks approver notifications read when the active step is completed or paused", () => {
    expect(migration).toContain("old.status = 'active'");
    expect(migration).toContain("new.status <> 'active'");
    expect(migration).toContain("set read_at = coalesce(read_at, now())");
    expect(migration).toContain("'Employee response submitted'");
  });

  it("notifies employees when requests are approved or rejected", () => {
    expect(migration).toContain("create trigger requests_notify_final_status");
    expect(migration).toContain("'Request approved'");
    expect(migration).toContain("'Request rejected'");
    expect(migration).toContain("new.requested_by");
  });

  it("backfills currently active approval steps after deployment", () => {
    expect(migration).toContain("from public.approval_steps approval_step");
    expect(migration).toContain("where approval_step.status = 'active'");
    expect(migration).toContain("not exists");
  });

  it("shows only unread actionable notifications in the header menu", () => {
    expect(notificationData).toContain('.is("read_at", null)');
    expect(notificationData).toContain("unreadCount: notifications.length");
  });

  it("revalidates the app shell after notification-changing actions", () => {
    expect(approvalActions).toContain('revalidatePath("/", "layout")');
    expect(changeRequestActions).toContain('revalidatePath("/", "layout")');
  });

  it("marks completed information-request notifications read", () => {
    expect(completionMigration).toContain("create trigger change_requests_complete_notifications");
    expect(completionMigration).toContain("old.status = 'open' and new.status <> 'open'");
    expect(completionMigration).toContain("recipient_id = old.requested_from");
    expect(completionMigration).toContain("change_request_id = old.id");
    expect(completionMigration).toContain("'Changes requested'");
  });
});
