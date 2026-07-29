import type { ReactNode } from "react";
import Link from "next/link";

import { AttachmentsSection } from "@/components/attachments/attachments-section";
import { InitialsAvatar } from "@/components/brand/product-mark";
import { CommentForm } from "@/components/comments/comment-form";
import { PageHeader } from "@/components/layout/page-header";
import { ApprovalTimeline } from "@/components/requests/approval-timeline";
import { ChangeRequestPanel } from "@/components/requests/change-request-panel";
import { RequestDetailActions } from "@/components/requests/request-detail-actions";
import { StatusBadge } from "@/components/status/status-badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getAuthenticatedProfile } from "@/lib/data/profiles";
import { getRequestDetail } from "@/lib/data/requests";
import { formatCurrency, formatDate, formatDateTime, formatStatus } from "@/lib/formatters";
import { cn } from "@/lib/utils";

export default async function RequestDetailPage({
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

  return (
    <div className="grid gap-6">
      <PageHeader
        title={request.title ?? "Untitled invoice draft"}
        description={`${request.referenceNumber ?? "No invoice number"} · ${formatCurrency(request.amount, request.currency)} · ${request.requesterName ?? "Unknown submitter"}`}
        action={canEditDraft ? <RequestDetailActions requestId={request.id} /> : null}
      />

      <Link href="/requests" className="w-fit text-sm text-muted-foreground hover:underline">
        Back to invoices
      </Link>

      <section className="grid gap-4 rounded-xl border bg-card p-4 md:grid-cols-4">
        <Detail label="Status" value={<StatusBadge status={request.status} />} />
        <Detail label="Invoice amount" value={formatCurrency(request.amount, request.currency)} />
        <Detail label="Submitted by" value={request.requesterName ?? "Unknown"} />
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
                <Detail label="Approval rule" value={request.workflowRuleName ?? "Not assigned"} />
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
