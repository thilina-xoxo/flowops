import Link from "next/link";

import { AttachmentsSection } from "@/components/attachments/attachments-section";
import { CommentForm } from "@/components/comments/comment-form";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { RequestDetailActions } from "@/components/requests/request-detail-actions";
import { buttonVariants } from "@/components/ui/button";
import { getAuthenticatedProfile } from "@/lib/data/profiles";
import { getRequestDetail } from "@/lib/data/requests";
import { cn } from "@/lib/utils";
import { formatDate, formatStatus } from "@/lib/formatters";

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

  return (
    <div className="grid gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <Link href="/requests" className="text-sm text-muted-foreground hover:underline">
            Back to requests
          </Link>
          <h1 className="mt-2 text-2xl font-semibold tracking-normal">
            {request.title ?? "Untitled draft"}
          </h1>
          <Badge variant={statusBadgeVariant(request.status)} className="mt-2">
            {formatStatus(request.status)}
          </Badge>
        </div>
        {canEditDraft ? <RequestDetailActions requestId={request.id} /> : null}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Request details</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="grid gap-4 text-sm md:grid-cols-2">
            <Detail label="Amount" value={formatAmount(request.amount, request.currency)} />
            <Detail label="Category" value={request.category ?? "Not set"} />
            <Detail label="Required by" value={formatDate(request.requiredBy)} />
            <Detail label="Requester" value={request.requesterName ?? "Unknown"} />
            <Detail label="Department" value={request.departmentName ?? "Not assigned"} />
            <Detail label="Workflow rule" value={request.workflowRuleName ?? "Not assigned"} />
            <Detail label="Supplier" value={request.supplierName ?? "Not set"} />
            <Detail label="Cost center" value={request.costCenter ?? "Not set"} />
            <Detail label="Reference" value={request.referenceNumber ?? "Not set"} />
            <Detail label="Created" value={formatDate(request.createdAt)} />
            <Detail label="Updated" value={formatDate(request.updatedAt)} />
          </dl>
          <div className="mt-5 grid gap-2 text-sm">
            <span className="text-muted-foreground">Business justification</span>
            <p>{request.businessJustification ?? "Not set"}</p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Approval timeline</CardTitle>
        </CardHeader>
        <CardContent>
          {request.approvalSteps.length ? (
            <ol className="grid gap-3">
              {request.approvalSteps.map((step) => (
                <li key={step.id} className="rounded-lg border p-4 text-sm">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <span className="font-medium">
                        {step.stepOrder}. {formatStatus(step.stage)}
                      </span>
                      <p className="mt-1 text-muted-foreground">
                        Approver: {step.assignedApproverName ?? "Unassigned"}
                      </p>
                    </div>
                    <Badge variant={statusBadgeVariant(step.status)}>
                      {formatStatus(step.status)}
                    </Badge>
                  </div>
                  <dl className="mt-3 grid gap-3 sm:grid-cols-2">
                    <Detail label="Activated" value={formatDateTime(step.activatedAt)} />
                    <Detail label="Acted" value={formatDateTime(step.actedAt)} />
                  </dl>
                  {step.approvalComment ? (
                    <div className="mt-3 rounded-md bg-muted p-3">
                      <p className="font-medium">Approval comment</p>
                      <p className="mt-1 text-muted-foreground">{step.approvalComment.body}</p>
                      <p className="mt-2 text-xs text-muted-foreground">
                        {step.approvalComment.authorName ?? "Unknown"} on{" "}
                        {formatDateTime(step.approvalComment.createdAt)}
                      </p>
                    </div>
                  ) : null}
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-sm text-muted-foreground">
              No approval stages have been generated yet.
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Audit history</CardTitle>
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
                        by {log.actorName ?? "Unknown"} on {formatDateTime(log.createdAt)}
                      </p>
                    </div>
                    <Badge variant="outline">
                      {formatStatus(log.oldState ?? "not set")} to{" "}
                      {formatStatus(log.newState ?? "not set")}
                    </Badge>
                  </div>
                  <p className="mt-2 text-muted-foreground">
                    {summarizeMetadata(log.metadata)}
                  </p>
                  <details className="mt-2">
                    <summary className="cursor-pointer text-muted-foreground hover:text-foreground">
                      Raw metadata
                    </summary>
                    <pre className="mt-2 overflow-x-auto rounded-md bg-muted p-3 text-xs">
                      {JSON.stringify(log.metadata, null, 2)}
                    </pre>
                  </details>
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-sm text-muted-foreground">No audit events yet.</p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Attachments</CardTitle>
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
          <CardTitle>Comments</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-5">
          <CommentForm requestId={request.id} />
          {request.comments.length ? (
            <ol className="grid gap-3">
              {request.comments.map((comment) => (
                <li key={comment.id} className="rounded-lg border p-3 text-sm">
                  <p>{comment.body}</p>
                  <p className="mt-2 text-xs text-muted-foreground">
                    {comment.authorName ?? "Unknown"} on {formatDateTime(comment.createdAt)}
                  </p>
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-sm text-muted-foreground">No comments yet.</p>
          )}
        </CardContent>
      </Card>

      <Link href="/requests" className={cn(buttonVariants({ variant: "outline" }), "w-fit")}>
        Back to list
      </Link>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  );
}

function formatAmount(amount: number | null, currency: string) {
  if (amount === null) {
    return "Not set";
  }

  return `${currency} ${amount.toLocaleString()}`;
}

function formatDateTime(value: string | null) {
  if (!value) {
    return "Not set";
  }

  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function statusBadgeVariant(status: string) {
  if (status === "approved") {
    return "secondary";
  }

  if (status === "rejected") {
    return "destructive";
  }

  if (status === "active") {
    return "default";
  }

  return "outline";
}

function summarizeMetadata(metadata: Record<string, unknown>) {
  const entries = Object.entries(metadata).filter(([, value]) => value !== null);

  if (!entries.length) {
    return "No additional metadata.";
  }

  return entries
    .slice(0, 3)
    .map(([key, value]) => `${formatStatus(key)}: ${String(value)}`)
    .join("; ");
}
