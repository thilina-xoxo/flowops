import Link from "next/link";
import { ArrowRight, ClipboardList, ShieldCheck } from "lucide-react";

import { PageHeader } from "@/components/layout/page-header";
import { StatusBadge } from "@/components/status/status-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { getAssignedApprovals } from "@/lib/data/approvals";
import { getAdminDashboardData } from "@/lib/data/admin";
import { getAuthenticatedProfile } from "@/lib/data/profiles";
import { getMyAttentionRequests, getMyRequests } from "@/lib/data/requests";
import { formatCurrency, formatDate, formatStatus } from "@/lib/formatters";
import { cn } from "@/lib/utils";

const DASHBOARD_INVOICE_SUMMARY_LIMIT = 4;

export default async function DashboardPage() {
  const [profile, requestsResult, approvalsResult, attentionResult] = await Promise.all([
    getAuthenticatedProfile(),
    getMyRequests(),
    getAssignedApprovals(),
    getMyAttentionRequests(),
  ]);
  const adminData =
    profile?.role === "administrator" ? await getAdminDashboardData() : null;
  const requests = requestsResult.data;
  const counts = {
    draft: requests.filter((request) => request.status === "draft").length,
    pending: requests.filter((request) => request.status.startsWith("pending_")).length,
    approved: requests.filter((request) => request.status === "approved").length,
    rejected: requests.filter((request) => request.status === "rejected").length,
  };
  const recentRequests = requests.slice(0, DASHBOARD_INVOICE_SUMMARY_LIMIT);
  const pendingApprovals = approvalsResult.data.filter(
    (approval) => approval.stepStatus === "active"
  );
  const isPurchasingOfficer = profile?.role === "employee";
  const isApprover =
    profile?.role === "manager" || profile?.role === "finance" || profile?.role === "director";
  const actionableApprovals = approvalsResult.data.filter(
    (approval) =>
      approval.stepStatus === "active" &&
      approval.requestStatus === `pending_${approval.stage}`
  );
  const approverPendingStatus = getApproverPendingStatus(profile?.role);
  const approverCounts = {
    active: actionableApprovals.length,
    approved: requests.filter((request) => request.status === "approved").length,
    rejected: requests.filter((request) => request.status === "rejected").length,
  };
  const adminCounts = {
    total: requests.length,
    pending: requests.filter((request) => request.status.startsWith("pending_")).length,
    approved: requests.filter((request) => request.status === "approved").length,
    rejected: requests.filter((request) => request.status === "rejected").length,
  };

  return (
    <div className="grid gap-6">
      <PageHeader
        title={getDashboardTitle(profile?.role)}
        description={getDashboardDescription(profile?.role, profile?.fullName)}
        action={isPurchasingOfficer ? (
          <Link href="/requests/new" className={cn(buttonVariants())}>
            Create Invoice
          </Link>
        ) : null}
      />

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {isPurchasingOfficer ? (
          <>
            <MetricCard label="Draft invoices" value={counts.draft} />
            <MetricCard label="Awaiting approval" value={counts.pending} />
            <MetricCard label="Approved for payment" value={counts.approved} />
            <MetricCard label="Rejected" value={counts.rejected} />
          </>
        ) : isApprover ? (
          <>
            <MetricCard
              label="Awaiting approval"
              value={approverCounts.active}
              href={approverPendingStatus ? `/requests?status=${approverPendingStatus}` : "/requests"}
            />
            <MetricCard
              label="Approved for payment"
              value={approverCounts.approved}
              href="/requests?status=approved"
            />
            <MetricCard
              label="Rejected"
              value={approverCounts.rejected}
              href="/requests?status=rejected"
            />
          </>
        ) : (
          <>
            <MetricCard label="Total invoices" value={adminCounts.total} />
            <MetricCard label="Pending invoices" value={adminCounts.pending} />
            <MetricCard label="Approved for payment" value={adminCounts.approved} />
            <MetricCard label="Rejected" value={adminCounts.rejected} />
          </>
        )}
      </section>

      <div className="grid items-stretch gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <Card className="h-full">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ClipboardList className="size-4" aria-hidden="true" />
              {isPurchasingOfficer ? "Recent invoices" : "Recent invoice records"}
            </CardTitle>
          </CardHeader>
          <CardContent className="max-h-[21rem] overflow-hidden">
            {recentRequests.length ? (
              <ol className="grid gap-3">
                {recentRequests.map((request) => (
                  <li key={request.id} className="rounded-lg border p-3">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0">
                        <Link
                          href={`/requests/${request.id}`}
                          className="line-clamp-2 font-medium hover:underline"
                        >
                          {request.title ?? "Untitled invoice draft"}
                        </Link>
                        <p className="mt-1 text-sm text-muted-foreground">
                          {request.category ?? "Uncategorized"} ·{" "}
                          {formatCurrency(request.amount, request.currency)}
                        </p>
                      </div>
                      <StatusBadge status={request.status} />
                    </div>
                  </li>
                ))}
              </ol>
            ) : (
              <EmptyState
                title="No invoices yet"
                text="Create your first maritime supplier invoice when it is ready for approval."
                href="/requests/new"
                action="Create Invoice"
              />
            )}
          </CardContent>
        </Card>

        <Card className="h-full">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="size-4" aria-hidden="true" />
              {isPurchasingOfficer
                ? "Invoices requiring your attention"
                : "Invoices requiring review"}
            </CardTitle>
          </CardHeader>
          <CardContent className="max-h-[21rem] overflow-hidden">
            {isPurchasingOfficer ? (
              attentionResult.data.length ? (
                <ol className="grid gap-3">
                  {attentionResult.data.slice(0, DASHBOARD_INVOICE_SUMMARY_LIMIT).map((changeRequest) => (
                    <li key={changeRequest.id} className="rounded-lg border p-3 text-sm">
                      <Link
                        href={`/requests/${changeRequest.requestId}`}
                        className="line-clamp-2 font-medium hover:underline"
                      >
                        {changeRequest.requestTitle ?? "Untitled invoice"}
                      </Link>
                      <p className="mt-1 text-muted-foreground">
                        {formatStatus(changeRequest.requestType)} requested by{" "}
                        {changeRequest.requestedByName ?? "reviewer"}
                      </p>
                    </li>
                  ))}
                </ol>
              ) : (
                <div className="text-sm">
                  <p className="font-medium">You&apos;re all caught up</p>
                  <p className="mt-1 text-muted-foreground">
                    No invoices currently require additional information or updates from you.
                  </p>
                </div>
              )
            ) : pendingApprovals.length ? (
              <ol className="grid gap-3">
                {pendingApprovals.slice(0, DASHBOARD_INVOICE_SUMMARY_LIMIT).map((approval) => (
                  <li key={approval.stepId} className="rounded-lg border p-3 text-sm">
                    <Link
                      href={`/requests/${approval.requestId}`}
                      className="line-clamp-2 font-medium hover:underline"
                    >
                      {approval.requestTitle ?? "Untitled invoice"}
                    </Link>
                    <p className="mt-1 text-muted-foreground">
                      {formatStatus(approval.stage)} review ·{" "}
                      {formatDate(approval.submittedAt)}
                    </p>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-sm text-muted-foreground">
                No invoices require your review.
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {adminData ? (
        <Card>
          <CardHeader>
            <CardTitle>Administration summary</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {adminData.metrics.slice(0, 6).map((metric) => (
              <div key={metric.label} className="rounded-lg border p-3">
                <p className="text-sm text-muted-foreground">{metric.label}</p>
                <p className="mt-1 text-xl font-semibold">{metric.value}</p>
              </div>
            ))}
            <Link
              href="/admin"
              className="inline-flex items-center gap-2 rounded-lg border p-3 text-sm font-medium hover:bg-muted"
            >
              Open administration
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}

function getDashboardTitle(role?: string) {
  if (role === "employee") return "Invoice Dashboard";
  if (role === "manager") return "Manager Approvals";
  if (role === "finance") return "Finance Review";
  if (role === "director") return "Director Approvals";
  if (role === "administrator") return "Administration Dashboard";
  return "Dashboard";
}

function getDashboardDescription(role?: string, fullName?: string) {
  const greeting = fullName ? `Welcome back, ${fullName}. ` : "";

  if (role === "employee") {
    return `${greeting}Create HansePort maritime service invoices, track approval progress, and respond to information requests.`;
  }

  if (role === "manager") {
    return `${greeting}Review assigned port and vessel service invoices and make timely approval decisions.`;
  }

  if (role === "finance") {
    return `${greeting}Validate EUR invoice and payment details before final authorisation.`;
  }

  if (role === "director") {
    return `${greeting}Review and authorise high-value maritime service invoices assigned to you.`;
  }

  if (role === "administrator") {
    return `${greeting}Monitor invoice approval activity and manage configured approval rules.`;
  }

  return `${greeting}Track HansePort invoice approvals from one secure workspace.`;
}

function getApproverPendingStatus(role?: string) {
  if (role === "manager") return "pending_manager";
  if (role === "finance") return "pending_finance";
  if (role === "director") return "pending_director";
  return null;
}

function MetricCard({
  label,
  value,
  href,
}: {
  label: string;
  value: number;
  href?: string;
}) {
  const content = (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm text-muted-foreground">{label}</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-2xl font-semibold">{value}</p>
      </CardContent>
    </Card>
  );

  if (!href) {
    return content;
  }

  return (
    <Link href={href} className="block rounded-xl focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
      {content}
    </Link>
  );
}

function EmptyState({
  title,
  text,
  href,
  action,
}: {
  title: string;
  text: string;
  href: string;
  action: string;
}) {
  return (
    <div className="rounded-lg border border-dashed p-5 text-sm">
      <p className="font-medium">{title}</p>
      <p className="mt-1 text-muted-foreground">{text}</p>
      <Link href={href} className={cn(buttonVariants({ variant: "outline", size: "sm" }), "mt-4")}>
        {action}
      </Link>
    </div>
  );
}
