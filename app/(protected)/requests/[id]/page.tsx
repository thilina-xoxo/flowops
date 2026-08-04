import type { ReactNode } from "react";
import Link from "next/link";
import { Suspense } from "react";

import { AttachmentsSection } from "@/components/attachments/attachments-section";
import { ManagerApprovalActions } from "@/components/approvals/manager-approval-actions";
import { InitialsAvatar } from "@/components/brand/product-mark";
import { CommentForm } from "@/components/comments/comment-form";
import { PageHeader } from "@/components/layout/page-header";
import { ApprovalProgressBar } from "@/components/requests/approval-progress-bar";
import { ApprovalTimeline } from "@/components/requests/approval-timeline";
import { ChangeRequestPanel } from "@/components/requests/change-request-panel";
import { RequestDetailActions } from "@/components/requests/request-detail-actions";
import { RequestDetailLoading } from "@/components/requests/request-loading-states";
import { StatusBadge } from "@/components/status/status-badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getAuthenticatedProfile } from "@/lib/data/profiles";
import { getRequestDetail } from "@/lib/data/requests";
import type { RequestDetail } from "@/lib/data/requests";
import { formatCurrency, formatDate, formatDateTime, formatStatus } from "@/lib/formatters";
import { cn } from "@/lib/utils";

export default async function RequestDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<RequestDetailLoading />}>
      <RequestDetailContent params={params} />
    </Suspense>
  );
}

async function RequestDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [request, profile] = await Promise.all([
    getRequestDetail(id),
    getAuthenticatedProfile(),
  ]);
  const canEditDraft = request.status === "draft" && request.requestedBy === profile?.id;
  const canDeleteAttachments = canEditDraft;
  const isOwner = request.requestedBy === profile?.id;
  const isPurchasingOfficerOwner = isOwner && profile?.role === "employee";
  const requesterDisplayName =
    request.requesterName ?? (isOwner ? profile?.fullName : null) ?? "Purchasing Officer";
  const activeApprovalStep = request.approvalSteps.find(
    (step) =>
      step.status === "active" &&
      step.assignedApproverId === profile?.id &&
      request.status === `pending_${step.stage}`
  );

  if (activeApprovalStep) {
    return (
      <div className="grid max-w-full gap-4 overflow-x-hidden">
        <Link href="/approvals" className="w-fit text-sm text-muted-foreground hover:underline">
          Back to My Approvals
        </Link>

        <div className="grid min-w-0 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(20rem,23.75rem)]">
          <div className="min-w-0 rounded-lg border bg-card">
            <section className="grid min-w-0 gap-5 p-5">
              <div>
                <h2 className="text-base font-semibold">Invoice overview</h2>
              </div>

              <div className="grid min-w-0 gap-5">
                <div className="grid min-w-0 gap-3 border-b pb-5">
                  <p className="text-sm font-medium">Invoice details</p>
                  <dl className="grid min-w-0 gap-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
                    <Detail label="Invoice number" value={notProvided(request.referenceNumber)} />
                    <Detail label="Supplier" value={notProvided(request.supplierName)} />
                    <Detail label="Category" value={notProvided(request.category)} />
                    <Detail label="Approval status" value={<StatusBadge status={request.status} />} />
                  </dl>
                </div>

                <div className="grid min-w-0 gap-3 border-b pb-5">
                  <p className="text-sm font-medium">Financial details</p>
                  <dl className="grid min-w-0 gap-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
                    <Detail label="Amount" value={formatCurrency(request.amount, request.currency)} />
                    <Detail label="Currency" value={request.currency} />
                    <Detail label="Due date" value={formatDate(request.requiredBy)} />
                    <Detail label="Cost centre" value={notProvided(request.costCenter)} />
                  </dl>
                </div>

                <div className="grid min-w-0 gap-3 border-b pb-5">
                  <p className="text-sm font-medium">Submission details</p>
                  <dl className="grid min-w-0 gap-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
                    <Detail label="Submitted by" value={requesterDisplayName} />
                    <Detail label="Department" value={request.departmentName ?? "Not assigned"} />
                    <Detail label="Submitted date" value={formatDate(request.createdAt)} />
                  </dl>
                </div>

                <div className="grid min-w-0 gap-2 text-sm">
                  <span className="text-muted-foreground">Business justification</span>
                  <p className="min-w-0 leading-6 [overflow-wrap:anywhere]">
                    {notProvided(request.businessJustification)}
                  </p>
                </div>
              </div>
            </section>

            <ChangeRequestResponses changeRequests={request.changeRequests} />

            <section className="grid min-w-0 gap-5 border-t p-5">
              <div>
                <h2 className="text-base font-semibold">Invoice documents</h2>
              </div>
              <AttachmentsSection
                requestId={request.id}
                attachments={request.attachments}
                canDelete={false}
                canUpload={false}
              />
            </section>

            <section className="grid min-w-0 gap-5 border-t p-5">
              <div>
                <h2 className="text-base font-semibold">Comments</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Add context or clarification for this invoice.
                </p>
              </div>

              {request.comments.length ? (
                <ol className="grid min-w-0 gap-0">
                  {request.comments.map((comment) => (
                    <li
                      key={comment.id}
                      className="flex min-w-0 gap-3 border-t py-4 first:border-t-0 first:pt-0 last:pb-0"
                    >
                      <InitialsAvatar name={comment.authorName} />
                      <div className="min-w-0 text-sm">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <p className="font-medium">{comment.authorName ?? "Unknown"}</p>
                          <span className="text-xs text-muted-foreground">
                            {formatStatus(comment.authorRole ?? "User")}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {formatDateTime(comment.createdAt)}
                          </span>
                        </div>
                        <p className="mt-1 leading-6 [overflow-wrap:anywhere]">{comment.body}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              ) : null}

              <div className="border-t pt-5">
                <CommentForm
                  requestId={request.id}
                  label="Add a comment"
                  helperText="Provide any context relevant to this review."
                  buttonLabel="Post Comment"
                />
              </div>
            </section>
          </div>

          <aside className="grid min-w-0 max-w-full content-start gap-6 xl:sticky xl:top-[calc(var(--app-header-height)+1.5rem)]">
            <ManagerApprovalActions
              stepId={activeApprovalStep.id}
              stage={
                activeApprovalStep.stage === "director"
                  ? "director"
                  : activeApprovalStep.stage === "finance"
                    ? "finance"
                    : "manager"
              }
            />
          </aside>
        </div>
      </div>
    );
  }

  if (isPurchasingOfficerOwner) {
    const reviewerComments = [
      ...request.comments
        .filter((comment) =>
          ["manager", "finance", "director", "administrator"].includes(comment.authorRole ?? "")
        )
        .map((comment) => ({
          id: comment.id,
          body: comment.body,
          createdAt: comment.createdAt,
          authorName: comment.authorName,
          authorRole: comment.authorRole,
        })),
      ...request.approvalSteps
        .filter((step) => step.approvalComment)
        .map((step) => ({
          id: `${step.id}-approval-comment`,
          body: step.approvalComment?.body ?? "",
          createdAt: step.approvalComment?.createdAt ?? null,
          authorName: step.approvalComment?.authorName ?? step.assignedApproverName,
          authorRole: step.stage,
        })),
    ].sort(
      (first, second) =>
        new Date(second.createdAt ?? 0).getTime() - new Date(first.createdAt ?? 0).getTime()
    );

    return (
      <div className="grid gap-5">
        <PageHeader
          title={request.title ?? "Untitled invoice draft"}
          description="View invoice details, approval status, and reviewer feedback."
          action={
            <div className="flex flex-wrap items-center gap-3">
              <StatusBadge status={request.status} />
              {canEditDraft ? <RequestDetailActions requestId={request.id} /> : null}
            </div>
          }
        />

        <Link href="/requests" className="w-fit text-sm text-muted-foreground hover:underline">
          Back to My Invoices
        </Link>

        <section className="grid min-w-0 gap-5 rounded-lg border bg-card p-5">
          <div>
            <h2 className="text-base font-semibold">Invoice overview</h2>
          </div>

          <div className="grid min-w-0 gap-5">
            <div className="grid min-w-0 gap-3 border-b pb-5">
              <p className="text-sm font-medium">Invoice details</p>
              <dl className="grid min-w-0 gap-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
                <Detail label="Supplier" value={notProvided(request.supplierName)} />
                <Detail label="Invoice number" value={notProvided(request.referenceNumber)} />
                <Detail label="Category" value={notProvided(request.category)} />
              </dl>
            </div>

            <div className="grid min-w-0 gap-3 border-b pb-5">
              <p className="text-sm font-medium">Financial details</p>
              <dl className="grid min-w-0 gap-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
                <Detail
                  label="Invoice amount"
                  value={formatCurrency(request.amount, request.currency)}
                />
                <Detail label="Due date" value={formatDate(request.requiredBy)} />
                <Detail label="Cost centre" value={notProvided(request.costCenter)} />
              </dl>
            </div>

            <div className="grid min-w-0 gap-3 border-b pb-5">
              <p className="text-sm font-medium">Submission details</p>
              <dl className="grid min-w-0 gap-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
                <Detail label="Submitted by" value={requesterDisplayName} />
                <Detail label="Department" value={request.departmentName ?? "Not assigned"} />
                <Detail label="Submitted date" value={formatDate(request.createdAt)} />
              </dl>
            </div>

            <div className="grid min-w-0 gap-2 text-sm">
              <span className="text-muted-foreground">Business justification</span>
              <p className="min-w-0 leading-6 [overflow-wrap:anywhere]">
                {notProvided(request.businessJustification)}
              </p>
            </div>
          </div>
        </section>

        <ApprovalProgressBar requestStatus={request.status} steps={request.approvalSteps} />

        {request.activeChangeRequest ? (
          <ChangeRequestPanel
            changeRequest={request.activeChangeRequest}
            request={request}
            isOwner={isOwner}
          />
        ) : null}

        <section className="grid min-w-0 gap-4 rounded-lg border bg-card p-5">
          <div>
            <h2 className="text-base font-semibold">Comments</h2>
          </div>

          {reviewerComments.length ? (
            <ol className="grid min-w-0 gap-0">
              {reviewerComments.map((comment) => (
                <li
                  key={comment.id}
                  className="flex min-w-0 gap-3 border-t py-4 first:border-t-0 first:pt-0 last:pb-0"
                >
                  <InitialsAvatar name={comment.authorName} />
                  <div className="min-w-0 text-sm">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <p className="font-medium">{comment.authorName ?? "Reviewer"}</p>
                      <span className="text-xs text-muted-foreground">
                        {formatStatus(comment.authorRole ?? "User")}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {formatDateTime(comment.createdAt)}
                      </span>
                    </div>
                    <p className="mt-1 leading-6 [overflow-wrap:anywhere]">{comment.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <div className="rounded-lg border border-dashed p-4 text-sm">
              <p className="font-medium">No reviewer comments</p>
              <p className="mt-1 text-muted-foreground">
                Reviewer comments will appear here when additional context is provided.
              </p>
            </div>
          )}
        </section>

        {request.attachments.length ? (
          <section className="grid min-w-0 gap-4 rounded-lg border bg-card p-5">
            <div>
              <h2 className="text-base font-semibold">Supporting documents</h2>
            </div>
            <AttachmentsSection
              requestId={request.id}
              attachments={request.attachments}
              canDelete={false}
              canUpload={false}
            />
          </section>
        ) : null}
      </div>
    );
  }

  return (
    <div className="grid gap-6">
      <PageHeader
        title={request.title ?? "Untitled invoice draft"}
        description={`${request.referenceNumber ?? "No invoice number"} · ${formatCurrency(request.amount, request.currency)} · ${requesterDisplayName}`}
        action={canEditDraft ? <RequestDetailActions requestId={request.id} /> : null}
      />

      <Link href="/requests" className="w-fit text-sm text-muted-foreground hover:underline">
        Back to invoices
      </Link>

      <section className="grid gap-4 rounded-xl border bg-card p-4 md:grid-cols-4">
        <Detail label="Status" value={<StatusBadge status={request.status} />} />
        <Detail label="Invoice amount" value={formatCurrency(request.amount, request.currency)} />
        <Detail label="Submitted by" value={requesterDisplayName} />
        <Detail label="Created" value={formatDate(request.createdAt)} />
      </section>

      {request.activeChangeRequest ? (
        <ChangeRequestPanel
          changeRequest={request.activeChangeRequest}
          request={request}
          isOwner={isOwner}
        />
      ) : null}

      <div className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
        <div className="grid gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Invoice overview</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-5">
              <div className="grid gap-2 text-sm">
                <span className="text-muted-foreground">Business justification</span>
                <p className="leading-6">{request.businessJustification ?? "Not set"}</p>
              </div>
              <dl className="grid gap-4 text-sm md:grid-cols-2">
                <Detail label="Category" value={request.category ?? "Not set"} />
                <Detail label="Payment due date" value={formatDate(request.requiredBy)} />
                <Detail label="Department" value={request.departmentName ?? "Not assigned"} />
                <Detail label="Supplier name" value={request.supplierName ?? "Not set"} />
                <Detail label="Cost centre" value={request.costCenter ?? "Not set"} />
                <Detail label="Invoice number" value={request.referenceNumber ?? "Not set"} />
                <Detail label="Updated" value={formatDate(request.updatedAt)} />
              </dl>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Approval Progress</CardTitle>
            </CardHeader>
            <CardContent>
              <ApprovalTimeline steps={request.approvalSteps} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Invoice History</CardTitle>
            </CardHeader>
            <CardContent>
              {request.auditLogs.length ? (
                <ol className="grid gap-3">
                  {request.auditLogs.map((log) => (
                    <li key={log.id} className="rounded-lg border p-3 text-sm">
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                        <div>
                          <span className="font-medium">{formatStatus(log.eventType)}</span>
                          <p className="text-muted-foreground">
                            by {log.actorName ?? "System"} on {formatDateTime(log.createdAt)}
                          </p>
                        </div>
                        <span className="text-muted-foreground">
                          {formatStatus(log.oldState ?? "Not set")} to{" "}
                          {formatStatus(log.newState ?? "Not set")}
                        </span>
                      </div>
                      <p className="mt-2 text-muted-foreground">
                        {summarizeMetadata(log.metadata)}
                      </p>
                      <details className="mt-2">
                        <summary className="cursor-pointer text-muted-foreground hover:text-foreground">
                          Event details
                        </summary>
                        <pre className="mt-2 overflow-x-auto rounded-md bg-muted p-3 text-xs">
                          {JSON.stringify(log.metadata, null, 2)}
                        </pre>
                      </details>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="text-sm text-muted-foreground">No invoice history recorded.</p>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="grid content-start gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Invoice Documents</CardTitle>
            </CardHeader>
            <CardContent>
              <AttachmentsSection
                requestId={request.id}
                attachments={request.attachments}
                canDelete={canDeleteAttachments}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Discussion</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-5">
              <CommentForm requestId={request.id} />
              {request.comments.length ? (
                <ol className="grid gap-3">
                  {request.comments.map((comment) => (
                    <li key={comment.id} className="flex gap-3 rounded-lg border p-3 text-sm">
                      <InitialsAvatar name={comment.authorName} />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <p className="font-medium">{comment.authorName ?? "Unknown"}</p>
                          <span className="text-xs text-muted-foreground">
                            {formatStatus(comment.authorRole ?? "User")}
                          </span>
                        </div>
                        <p className="mt-1 leading-6">{comment.body}</p>
                        <p className="mt-2 text-xs text-muted-foreground">
                          {formatDateTime(comment.createdAt)}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="text-sm text-muted-foreground">No discussion yet.</p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <Link href="/requests" className={cn(buttonVariants({ variant: "outline" }), "w-fit")}>
        Back to invoices
      </Link>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div>
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-sm font-medium">{value}</dd>
    </div>
  );
}

function ChangeRequestResponses({
  changeRequests,
}: {
  changeRequests: RequestDetail["changeRequests"];
}) {
  const respondedRequests = changeRequests.filter(
    (changeRequest) => changeRequest.status === "responded"
  );

  if (!respondedRequests.length) {
    return null;
  }

  return (
    <section className="grid min-w-0 gap-5 border-t p-5">
      <div>
        <h2 className="text-base font-semibold">Additional information responses</h2>
      </div>
      <ol className="grid min-w-0 gap-3">
        {respondedRequests.map((changeRequest) => (
          <li key={changeRequest.id} className="grid gap-3 rounded-lg border p-3 text-sm">
            <div className="grid gap-3 sm:grid-cols-3">
              <Detail label="Information type" value={formatStatus(changeRequest.requestType)} />
              <Detail label="Allowed response" value={formatStatus(changeRequest.responseMode)} />
              <Detail
                label="Responded"
                value={formatDateTime(changeRequest.respondedAt)}
              />
            </div>
            <div className="grid gap-1">
              <p className="text-muted-foreground">Reviewer request</p>
              <p className="leading-6 [overflow-wrap:anywhere]">{changeRequest.message}</p>
            </div>
            {changeRequest.responseMessage ? (
              <div className="grid gap-1">
                <p className="text-muted-foreground">Purchasing Officer response</p>
                <p className="leading-6 [overflow-wrap:anywhere]">
                  {changeRequest.responseMessage}
                </p>
              </div>
            ) : null}
            {changeRequest.responseAttachments.length ? (
              <p className="text-muted-foreground">
                {changeRequest.responseAttachments.length} document
                {changeRequest.responseAttachments.length === 1 ? "" : "s"} included with this
                response. Use Invoice documents below to download files.
              </p>
            ) : null}
          </li>
        ))}
      </ol>
    </section>
  );
}

function notProvided(value: string | null) {
  return value?.trim() ? value : "Not provided";
}

function summarizeMetadata(metadata: Record<string, unknown>) {
  const entries = Object.entries(metadata).filter(([, value]) => value !== null);

  if (!entries.length) {
    return "No additional details.";
  }

  return entries
    .slice(0, 3)
    .map(([key, value]) => `${formatStatus(key)}: ${String(value)}`)
    .join("; ");
}
