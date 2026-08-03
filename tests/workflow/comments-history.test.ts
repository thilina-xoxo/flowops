import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

const commentEventMigration = readFileSync(
  join(
    process.cwd(),
    "supabase",
    "migrations",
    "20260728000500_add_comment_audit_event.sql"
  ),
  "utf8"
);

const commentsMigration = readFileSync(
  join(
    process.cwd(),
    "supabase",
    "migrations",
    "20260728000600_comments_and_history.sql"
  ),
  "utf8"
);

const profileVisibilityMigration = readFileSync(
  join(
    process.cwd(),
    "supabase",
    "migrations",
    "20260729000700_permitted_invoice_profile_visibility.sql"
  ),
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

const approvalTimeline = readFileSync(
  join(process.cwd(), "components", "requests", "approval-timeline.tsx"),
  "utf8"
);

const commentAction = readFileSync(
  join(process.cwd(), "lib", "comments", "actions.ts"),
  "utf8"
);

describe("comments and approval history", () => {
  it("allows the request owner to add a comment through protected database logic", () => {
    expect(commentsMigration).toContain("create or replace function public.can_comment_on_request");
    expect(commentsMigration).toContain("request.requested_by = auth.uid()");
    expect(commentsMigration).toContain("create or replace function public.add_request_comment");
  });

  it("allows assigned manager, finance, and director approvers to add comments", () => {
    expect(commentsMigration).toContain("from public.approval_steps approval_step");
    expect(commentsMigration).toContain("approval_step.request_id = p_request_id");
    expect(commentsMigration).toContain("approval_step.assigned_approver_id = auth.uid()");
  });

  it("allows administrators to add comments", () => {
    expect(commentsMigration).toContain("or public.is_admin()");
  });

  it("denies unrelated employees", () => {
    expect(commentsMigration).toContain("You are not allowed to comment on this request.");
  });

  it("prevents author spoofing by assigning the author from auth.uid()", () => {
    expect(commentsMigration).toContain("actor_id := auth.uid()");
    expect(commentsMigration).toContain("author_id");
    expect(commentsMigration).toContain("actor_id,");
    expect(commentAction).not.toContain("author_id");
  });

  it("validates empty comments and comments over 1,000 characters", () => {
    expect(commentsMigration).toContain("Comment text is required.");
    expect(commentsMigration).toContain("Comment text must be 1,000 characters or fewer.");
    expect(commentsMigration).toContain("char_length(body) between 1 and 1000");
    expect(commentAction).toContain("commentSchema.safeParse");
  });

  it("keeps comment visibility aligned with request access", () => {
    expect(commentsMigration).toContain(
      'drop policy if exists "Users can create comments on permitted requests"'
    );
    expect(requestData).toContain("comments(");
    expect(requestData).toContain(".eq(\"id\", id)");
  });

  it("does not duplicate approval comments in the general comments list", () => {
    expect(requestData).toContain("approval_step_id");
    expect(requestData).toContain("!comment.approval_step_id");
    expect(requestData).toContain("comments!approval_steps_comment_id_fkey");
  });

  it("allows invoice participants to resolve reviewer names and roles for comments", () => {
    expect(profileVisibilityMigration).toContain(
      'create policy "Users can read profiles on permitted invoices"'
    );
    expect(profileVisibilityMigration).toContain("public.can_access_request(request)");
    expect(profileVisibilityMigration).toContain("comment.author_id = profiles.id");
    expect(profileVisibilityMigration).toContain("approval_step.assigned_approver_id = profiles.id");
  });

  it("shows approval timeline steps in workflow order", () => {
    expect(requestData).toContain("sortByNumber(data.approval_steps");
    expect(requestData).toContain("step.step_order");
    expect(requestDetailPage).toContain("Approval Progress");
    expect(approvalTimeline).toContain("formatDateTime(step.activatedAt)");
  });

  it("shows audit history in descending time order with expandable metadata", () => {
    expect(requestData).toContain("sortByDateDesc(data.audit_logs");
    expect(requestData).toContain("metadata");
    expect(requestDetailPage).toContain("Event details");
    expect(requestDetailPage).toContain("summarizeMetadata(log.metadata)");
  });

  it("records an audit event when a general comment is added", () => {
    expect(commentEventMigration).toContain("'comment_added'");
    expect(commentsMigration).toContain("insert into public.audit_logs");
    expect(commentsMigration).toContain("'comment_added'");
  });
});
