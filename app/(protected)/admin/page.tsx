import Link from "next/link";

import { PageHeader } from "@/components/layout/page-header";
import { StatusBadge } from "@/components/status/status-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { getAdminDashboardData } from "@/lib/data/admin";
import { formatDate, formatStatus } from "@/lib/formatters";
import { cn } from "@/lib/utils";

export default async function AdminDashboardPage() {
  const dashboard = await getAdminDashboardData();

  return (
    <div className="grid gap-6">
      <PageHeader
        title="Administration"
        description="Monitor invoice approval activity and manage operational approval rules."
        action={
          <Link href="/admin/workflow-rules" className={cn(buttonVariants())}>
            Manage approval rules
          </Link>
        }
      />

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {dashboard.metrics.map((metric) => (
          <Card key={metric.label}>
            <CardHeader>
              <CardTitle className="text-sm text-muted-foreground">{metric.label}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-semibold">{metric.value}</p>
            </CardContent>
          </Card>
        ))}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Invoices by department</CardTitle>
          </CardHeader>
          <CardContent>
            {dashboard.requestsByDepartment.length ? (
              <div className="grid gap-3">
                {dashboard.requestsByDepartment.map((item) => (
                  <MetricRow key={item.departmentName} label={item.departmentName} value={item.count} />
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No invoice data yet.</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Invoices by status</CardTitle>
          </CardHeader>
          <CardContent>
            {dashboard.requestsByStatus.length ? (
              <div className="grid gap-3">
                {dashboard.requestsByStatus.map((item) => (
                  <div key={item.status} className="flex items-center justify-between gap-3">
                    <StatusBadge status={item.status} />
                    <span className="font-medium">{item.count}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No invoice data yet.</p>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent audit activity</CardTitle>
        </CardHeader>
        <CardContent>
          {dashboard.recentAuditActivity.length ? (
            <ol className="grid gap-3">
              {dashboard.recentAuditActivity.map((event) => (
                <li key={event.id} className="rounded-lg border p-3 text-sm">
                  <span className="font-medium">{formatStatus(event.eventType)}</span>
                  <span className="text-muted-foreground">
                    {" "}
                    by {event.actorName ?? "System"} on {formatDate(event.createdAt)}
                  </span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-sm text-muted-foreground">No audit events yet.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function MetricRow({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex items-center justify-between gap-3 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium">{value}</span>
    </div>
  );
}
