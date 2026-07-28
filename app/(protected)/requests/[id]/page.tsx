import Link from "next/link";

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
          <Badge variant="outline" className="mt-2">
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
                <li key={step.id} className="rounded-lg border p-3 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-medium">
                      {step.stepOrder}. {formatStatus(step.stage)}
                    </span>
                    <Badge variant="outline">{formatStatus(step.status)}</Badge>
                  </div>
                  <p className="mt-1 text-muted-foreground">
                    Approver: {step.assignedApproverName ?? "Unassigned"}
                  </p>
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
                <li key={log.id} className="text-sm">
                  <span className="font-medium">{formatStatus(log.eventType)}</span>
                  <span className="text-muted-foreground">
                    {" "}
                    by {log.actorName ?? "Unknown"} on {formatDate(log.createdAt)}
                  </span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-sm text-muted-foreground">No audit events yet.</p>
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
