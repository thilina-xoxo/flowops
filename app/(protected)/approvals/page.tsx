import Link from "next/link";

import { ManagerApprovalActions } from "@/components/approvals/manager-approval-actions";
import { PageHeader } from "@/components/layout/page-header";
import { StatusBadge } from "@/components/status/status-badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getAssignedApprovals } from "@/lib/data/approvals";
import { formatCurrency, formatDate, formatStatus } from "@/lib/formatters";
import { cn } from "@/lib/utils";

export default async function ApprovalsPage() {
  const { data, error, role } = await getAssignedApprovals();
  const roleLabel = role ? formatStatus(role) : "approval";

  return (
    <div className="grid gap-6">
      <PageHeader
        title={getApprovalPageTitle(role)}
        description={
          role
            ? `${roleLabel} decisions assigned to you, with invoice context and supporting records.`
            : "No approval queue is assigned to your role."
        }
      />

      <Card>
        <CardHeader>
          <CardTitle>{getApprovalSectionTitle(role, roleLabel)}</CardTitle>
        </CardHeader>
        <CardContent>
          {error ? (
            <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          ) : (
            <>
            <div className="grid gap-3 md:hidden">
              {data.length ? (
                data.map((approval) => {
                  const canAct =
                    approval.stepStatus === "active" &&
                    approval.requestStatus === `pending_${approval.stage}`;

                  return (
                    <article key={approval.stepId} className="rounded-lg border bg-card p-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <Link
                            href={`/requests/${approval.requestId}`}
                            className="font-medium hover:underline"
                          >
                            {approval.requestTitle ?? "Untitled invoice"}
                          </Link>
                          <p className="mt-1 text-sm text-muted-foreground">
                            {approval.requesterName ?? "Unknown"} ·{" "}
                            {approval.departmentName ?? "No department"}
                          </p>
                        </div>
                        <StatusBadge status={approval.stage} />
                      </div>
                      <div className="mt-3 grid gap-1 text-sm text-muted-foreground">
                        <span>{formatCurrency(approval.amount, approval.currency)}</span>
                        <span>Submitted {formatDate(approval.submittedAt)}</span>
                      </div>
                      <div className="mt-3">
                        {canAct ? (
                          <ManagerApprovalActions
                            stepId={approval.stepId}
                            stage={
                              approval.stage === "director"
                                ? "director"
                                : approval.stage === "finance"
                                  ? "finance"
                                  : "manager"
                            }
                          />
                        ) : (
                          <Link
                            href={`/requests/${approval.requestId}`}
                            className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
                          >
                            Review Invoice
                          </Link>
                        )}
                      </div>
                    </article>
                  );
                })
              ) : (
                <div className="rounded-lg border border-dashed p-5 text-sm text-muted-foreground">
                  No approvals require your attention.
                </div>
              )}
            </div>
            <div className="overflow-x-auto rounded-lg border">
            <Table className="hidden md:table">
              <TableHeader>
                <TableRow>
                  <TableHead>Invoice</TableHead>
                  <TableHead>Submitted by</TableHead>
                  <TableHead>Department</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Submitted</TableHead>
                  <TableHead>Stage</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.length ? (
                  data.map((approval) => {
                    const canAct =
                      approval.stepStatus === "active" &&
                      approval.requestStatus === `pending_${approval.stage}`;

                    return (
                      <TableRow key={approval.stepId}>
                        <TableCell>
                          <Link
                            href={`/requests/${approval.requestId}`}
                            className="font-medium hover:underline"
                          >
                            {approval.requestTitle ?? "Untitled invoice"}
                          </Link>
                        </TableCell>
                        <TableCell>{approval.requesterName ?? "Unknown"}</TableCell>
                        <TableCell>{approval.departmentName ?? "Not assigned"}</TableCell>
                        <TableCell>
                          {formatCurrency(approval.amount, approval.currency)}
                        </TableCell>
                        <TableCell>{formatDate(approval.submittedAt)}</TableCell>
                        <TableCell>
                          <div className="flex flex-col gap-1">
                            <StatusBadge status={approval.stage} />
                            <span className="text-xs text-muted-foreground">
                              {formatStatus(approval.stepStatus)}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="min-w-64">
                          {canAct ? (
                            <ManagerApprovalActions
                              stepId={approval.stepId}
                              stage={
                                approval.stage === "director"
                                  ? "director"
                                  : approval.stage === "finance"
                                    ? "finance"
                                    : "manager"
                              }
                            />
                          ) : (
                            <Link
                              href={`/requests/${approval.requestId}`}
                              className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
                            >
                              Review Invoice
                            </Link>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })
                ) : (
                  <TableRow>
                    <TableCell colSpan={7} className="h-24 text-center text-muted-foreground">
                      No {roleLabel} approvals assigned to you.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
            </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function getApprovalPageTitle(role: string | null) {
  if (role === "manager") return "Manager Approvals";
  if (role === "finance") return "Finance Review Queue";
  if (role === "director") return "High-Value Approvals";
  return "Approvals";
}

function getApprovalSectionTitle(role: string | null, roleLabel: string) {
  if (role === "manager") return "Invoices requiring review";
  if (role === "finance") return "Invoices awaiting finance validation";
  if (role === "director") return "High-value invoices requiring approval";
  return `Assigned ${roleLabel} approvals`;
}
