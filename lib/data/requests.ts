import { notFound } from "next/navigation";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { RequestStatus } from "@/lib/workflow/purchase-request";

export type RequestListItem = {
  id: string;
  title: string | null;
  amount: number | null;
  currency: string;
  category: string | null;
  requiredBy: string | null;
  status: RequestStatus;
  createdAt: string;
  updatedAt: string;
};

export type RequestDetail = RequestListItem & {
  businessJustification: string | null;
  supplierName: string | null;
  costCenter: string | null;
  referenceNumber: string | null;
  requestedBy: string;
  requesterName: string | null;
  requesterEmail: string | null;
  departmentName: string | null;
  workflowRuleName: string | null;
  approvalSteps: Array<{
    id: string;
    stage: string;
    stepOrder: number;
    status: string;
    assignedApproverName: string | null;
    actedAt: string | null;
  }>;
  auditLogs: Array<{
    id: string;
    eventType: string;
    oldState: string | null;
    newState: string | null;
    createdAt: string;
    actorName: string | null;
  }>;
};

type RequestListRow = {
  id: string;
  title: string | null;
  amount: number | null;
  currency: string;
  category: string | null;
  required_by: string | null;
  status: RequestStatus;
  created_at: string;
  updated_at: string;
};

type RequestDetailRow = RequestListRow & {
  business_justification: string | null;
  supplier_name: string | null;
  cost_center: string | null;
  reference_number: string | null;
  requested_by: string;
  profiles: { full_name: string | null; id: string } | null;
  departments: { name: string | null } | null;
  workflow_rules: { name: string | null } | null;
};

type ApprovalStepRow = {
  id: string;
  stage: string;
  step_order: number;
  status: string;
  acted_at: string | null;
  profiles: { full_name: string | null } | null;
};

type AuditLogRow = {
  id: string;
  event_type: string;
  old_state: string | null;
  new_state: string | null;
  created_at: string;
  profiles: { full_name: string | null } | null;
};

export async function getMyRequests(): Promise<{
  data: RequestListItem[];
  error: string | null;
}> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("requests")
    .select("id, title, amount, currency, category, required_by, status, created_at, updated_at")
    .order("updated_at", { ascending: false })
    .returns<RequestListRow[]>();

  if (error) {
    return { data: [], error: error.message };
  }

  return {
    data: data.map(mapRequestListRow),
    error: null,
  };
}

export async function getRequestDetail(id: string): Promise<RequestDetail> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("requests")
    .select(
      `
        id,
        title,
        business_justification,
        amount,
        currency,
        category,
        required_by,
        status,
        supplier_name,
        cost_center,
        reference_number,
        requested_by,
        created_at,
        updated_at,
        profiles!requests_requested_by_fkey(id, full_name),
        departments(name),
        workflow_rules(name)
      `
    )
    .eq("id", id)
    .maybeSingle()
    .returns<RequestDetailRow | null>();

  if (error || !data) {
    notFound();
  }

  const [{ data: approvalSteps }, { data: auditLogs }] = await Promise.all([
    supabase
      .from("approval_steps")
      .select("id, stage, step_order, status, acted_at, profiles!approval_steps_assigned_approver_id_fkey(full_name)")
      .eq("request_id", id)
      .order("step_order", { ascending: true })
      .returns<ApprovalStepRow[]>(),
    supabase
      .from("audit_logs")
      .select("id, event_type, old_state, new_state, created_at, profiles!audit_logs_actor_id_fkey(full_name)")
      .eq("request_id", id)
      .order("created_at", { ascending: false })
      .returns<AuditLogRow[]>(),
  ]);

  return {
    ...mapRequestListRow(data),
    businessJustification: data.business_justification,
    supplierName: data.supplier_name,
    costCenter: data.cost_center,
    referenceNumber: data.reference_number,
    requestedBy: data.requested_by,
    requesterName: data.profiles?.full_name ?? null,
    requesterEmail: null,
    departmentName: data.departments?.name ?? null,
    workflowRuleName: data.workflow_rules?.name ?? null,
    approvalSteps:
      approvalSteps?.map((step) => ({
        id: step.id,
        stage: step.stage,
        stepOrder: step.step_order,
        status: step.status,
        assignedApproverName: step.profiles?.full_name ?? null,
        actedAt: step.acted_at,
      })) ?? [],
    auditLogs:
      auditLogs?.map((log) => ({
        id: log.id,
        eventType: log.event_type,
        oldState: log.old_state,
        newState: log.new_state,
        createdAt: log.created_at,
        actorName: log.profiles?.full_name ?? null,
      })) ?? [],
  };
}

function mapRequestListRow(row: RequestListRow): RequestListItem {
  return {
    id: row.id,
    title: row.title,
    amount: row.amount,
    currency: row.currency,
    category: row.category,
    requiredBy: row.required_by,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
