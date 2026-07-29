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
  const recentRequests = requests.slice(0, 5);
  const pendingApprovals = approvalsResult.data.filter(
    (approval) => approval.stepStatus === "active"
  );

  return (
    <div className="grid gap-6">
      <PageHeader
        title="Dashboard"
        description={`Welcome back${profile?.fullName ? `, ${profile.fullName}` : ""}. Track your request work and approval activity from one secure workspace.`}
        action={
          <Link href="/requests/new" className={cn(buttonVariants())}>
            New request
          </Link>
        }
      />

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="My drafts" value={counts.draft} />
        <MetricCard label="Awaiting approval" value={counts.pending} />
        <MetricCard label="Approved" value={counts.approved} />
        <MetricCard label="Rejected" value={counts.rejected} />
      </section>

      <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ClipboardList className="size-4" aria-hidden="true" />
              Recent requests
            </CardTitle>
          </CardHeader>
          <CardContent>
            {recentRequests.length ? (
              <ol className="grid gap-3">
                {recentRequests.map((request) => (
                  <li key={request.id} className="rounded-lg border p-3">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0">
                        <Link
                          href={`/requests/${request.id}`}
                          className="font-medium hover:underline"
                        >
                          {request.title ?? "Untitled draft"}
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
                title="No requests yet"
                text="Create your first request when you are ready to start an approval workflow."
                href="/requests/new"
                action="Create request"
              />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="size-4" aria-hidden="true" />
              {profile?.role === "employee"
                ? "Requests requiring your attention"
                : "Work requiring attention"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {profile?.role === "employee" ? (
              attentionResult.data.length ? (
                <ol className="grid gap-3">
                  {attentionResult.data.slice(0, 5).map((changeRequest) => (
                    <li key={changeRequest.id} className="rounded-lg border p-3 text-sm">
                      <Link
                        href={`/requests/${changeRequest.requestId}`}
                        className="font-medium hover:underline"
                      >
                        {changeRequest.requestTitle ?? "Untitled request"}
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
                    No requests currently require additional information or updates from you.
                  </p>
                </div>
              )
            ) : pendingApprovals.length ? (
              <ol className="grid gap-3">
                {pendingApprovals.slice(0, 5).map((approval) => (
                  <li key={approval.stepId} className="rounded-lg border p-3 text-sm">
                    <Link
                      href={`/requests/${approval.requestId}`}
                      className="font-medium hover:underline"
                    >
                      {approval.requestTitle ?? "Untitled request"}
                    </Link>
                    <p className="mt-1 text-muted-foreground">
                      {formatStatus(approval.stage)} approval ·{" "}
                      {formatDate(approval.submittedAt)}
                    </p>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-sm text-muted-foreground">
                No approvals require your attention.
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

function MetricCard({ label, value }: { label: string; value: number }) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm text-muted-foreground">{label}</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-2xl font-semibold">{value}</p>
      </CardContent>
    </Card>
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
