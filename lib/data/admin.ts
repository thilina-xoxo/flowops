import { createSupabaseServerClient } from "@/lib/supabase/server";

export type AdminMetric = {
  label: string;
  value: string;
};

export type AdminDashboardData = {
  metrics: AdminMetric[];
  requestsByDepartment: Array<{ departmentName: string; count: number }>;
  requestsByStatus: Array<{ status: string; count: number }>;
  recentAuditActivity: Array<{
    id: string;
    eventType: string;
    actorName: string | null;
    createdAt: string;
  }>;
};

export type WorkflowRuleListItem = {
  id: string;
  name: string;
  minAmount: number;
  maxAmount: number | null;
  requiredStages: string[];
  isActive: boolean;
  priority: number;
  createdAt: string;
  updatedAt: string;
};

type RequestMetricRow = {
  id: string;
  status: string;
  submitted_at: string | null;
  departments: { name: string | null } | null;
};

type AuditMetricRow = {
  request_id: string | null;
  event_type: string;
  created_at: string;
  profiles: { full_name: string | null } | null;
};

type WorkflowRuleRow = {
  id: string;
  name: string;
  min_amount: number;
  max_amount: number | null;
  required_stages: string[];
  is_active: boolean;
  priority: number;
  created_at: string;
  updated_at: string;
};

export async function getAdminDashboardData(): Promise<AdminDashboardData> {
  const supabase = await createSupabaseServerClient();
  const [{ data: requests }, { data: auditLogs }] = await Promise.all([
    supabase
      .from("requests")
      .select("id, status, submitted_at, departments(name)")
      .returns<RequestMetricRow[]>(),
    supabase
      .from("audit_logs")
      .select("request_id, event_type, created_at, profiles!audit_logs_actor_id_fkey(full_name)")
      .order("created_at", { ascending: false })
      .limit(8)
      .returns<AuditMetricRow[]>(),
  ]);

  const requestRows = requests ?? [];
  const byStatus = countBy(requestRows, (request) => request.status);
  const pendingCount = requestRows.filter((request) =>
    request.status.startsWith("pending_")
  ).length;

  return {
    metrics: [
      { label: "Total invoices", value: String(requestRows.length) },
      { label: "Draft invoices", value: String(byStatus.get("draft") ?? 0) },
      { label: "Pending invoices", value: String(pendingCount) },
      { label: "Approved for payment", value: String(byStatus.get("approved") ?? 0) },
      { label: "Rejected invoices", value: String(byStatus.get("rejected") ?? 0) },
      { label: "Avg. approval duration", value: calculateAverageApprovalDuration(auditLogs ?? []) },
    ],
    requestsByDepartment: Array.from(
      countBy(requestRows, (request) => request.departments?.name ?? "Unassigned")
    ).map(([departmentName, count]) => ({ departmentName, count })),
    requestsByStatus: Array.from(byStatus).map(([status, count]) => ({ status, count })),
    recentAuditActivity:
      auditLogs?.map((log, index) => ({
        id: `${log.request_id ?? "system"}-${log.created_at}-${index}`,
        eventType: log.event_type,
        actorName: log.profiles?.full_name ?? null,
        createdAt: log.created_at,
      })) ?? [],
  };
}

export async function getWorkflowRules(): Promise<WorkflowRuleListItem[]> {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("workflow_rules")
    .select("id, name, min_amount, max_amount, required_stages, is_active, priority, created_at, updated_at")
    .order("priority", { ascending: true })
    .order("min_amount", { ascending: true })
    .returns<WorkflowRuleRow[]>();

  return data?.map(mapWorkflowRule) ?? [];
}

export async function getWorkflowRule(id: string): Promise<WorkflowRuleListItem | null> {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("workflow_rules")
    .select("id, name, min_amount, max_amount, required_stages, is_active, priority, created_at, updated_at")
    .eq("id", id)
    .maybeSingle()
    .returns<WorkflowRuleRow | null>();

  return data ? mapWorkflowRule(data) : null;
}

function mapWorkflowRule(row: WorkflowRuleRow): WorkflowRuleListItem {
  return {
    id: row.id,
    name: row.name,
    minAmount: row.min_amount,
    maxAmount: row.max_amount,
    requiredStages: row.required_stages,
    isActive: row.is_active,
    priority: row.priority,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function countBy<T>(rows: T[], getKey: (row: T) => string) {
  return rows.reduce((counts, row) => {
    const key = getKey(row);
    counts.set(key, (counts.get(key) ?? 0) + 1);
    return counts;
  }, new Map<string, number>());
}

function calculateAverageApprovalDuration(auditLogs: AuditMetricRow[]) {
  const submittedByRequest = new Map<string, number>();
  const approvedDurations: number[] = [];

  auditLogs.forEach((log) => {
    if (!log.request_id) {
      return;
    }

    if (log.event_type === "request_submitted") {
      submittedByRequest.set(log.request_id, new Date(log.created_at).getTime());
    }
  });

  auditLogs.forEach((log) => {
    if (!log.request_id) {
      return;
    }

    if (log.event_type === "approved" && submittedByRequest.has(log.request_id)) {
      const submittedAt = submittedByRequest.get(log.request_id);

      if (submittedAt) {
        approvedDurations.push(new Date(log.created_at).getTime() - submittedAt);
      }
    }
  });

  if (!approvedDurations.length) {
    return "Not enough data";
  }

  const averageMs =
    approvedDurations.reduce((total, duration) => total + duration, 0) /
    approvedDurations.length;
  const averageHours = averageMs / (1000 * 60 * 60);

  if (averageHours < 1) {
    return `${Math.max(1, Math.round(averageHours * 60))} min`;
  }

  return `${averageHours.toFixed(1)} hr`;
}
