import { notFound } from "next/navigation";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { RequestStatus } from "@/lib/workflow/purchase-request";

export type RequestListItem = {
  id: string;
  title: string | null;
  amount: number | null;
  currency: string;
  category: string | null;
  referenceNumber: string | null;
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
    assignedApproverId: string | null;
    assignedApproverName: string | null;
    activatedAt: string | null;
    actedAt: string | null;
    approvalComment: {
      body: string;
      createdAt: string;
      authorName: string | null;
    } | null;
  }>;
  auditLogs: Array<{
    id: string;
    eventType: string;
    oldState: string | null;
    newState: string | null;
    createdAt: string;
    actorName: string | null;
    metadata: Record<string, unknown>;
  }>;
  comments: Array<{
    id: string;
    body: string;
    createdAt: string;
    authorName: string | null;
    authorRole: string | null;
  }>;
  attachments: Array<{
    id: string;
    originalFilename: string;
    mimeType: string;
    fileSizeBytes: number;
    createdAt: string;
    uploaderName: string | null;
  }>;
  activeChangeRequest: ChangeRequestDetail | null;
  changeRequests: ChangeRequestDetail[];
};

export type RequestDashboardSummary = {
  counts: {
    draft: number;
    pending: number;
    approved: number;
    rejected: number;
    total: number;
  };
  recentRequests: RequestListItem[];
};

export type ChangeRequestDetail = {
  id: string;
  requestId: string;
  requestTitle: string | null;
  requestReference: string | null;
  requestedByName: string | null;
  requestedByRole: string | null;
  requestedStage: string;
  requestType: string;
  message: string;
  responseMode: string;
  allowedFields: string[];
  createdAt: string;
  status: string;
  responseMessage: string | null;
  respondedAt: string | null;
  responseAttachments: Array<{
    id: string;
    originalFilename: string;
    mimeType: string;
    fileSizeBytes: number;
    createdAt: string;
    uploaderName: string | null;
  }>;
};

type RequestListRow = {
  id: string;
  title: string | null;
  amount: number | null;
  currency: string;
  category: string | null;
  reference_number: string | null;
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
  assigned_approver_id: string | null;
  activated_at: string | null;
  acted_at: string | null;
  profiles: { full_name: string | null } | null;
  comments: {
    body: string;
    created_at: string;
    profiles: { full_name: string | null } | null;
  } | null;
};

type AuditLogRow = {
  id: string;
  event_type: string;
  old_state: string | null;
  new_state: string | null;
  created_at: string;
  profiles: { full_name: string | null } | null;
  metadata: Record<string, unknown> | null;
};

type CommentRow = {
  id: string;
  body: string;
  created_at: string;
  profiles: { full_name: string | null; role: string | null } | null;
};

type AttachmentRow = {
  id: string;
  original_file_name: string;
  mime_type: string;
  file_size_bytes: number;
  created_at: string;
  profiles: { full_name: string | null } | null;
};

type ChangeRequestRow = {
  id: string;
  request_id: string;
  requested_stage: string;
  request_type: string;
  message: string;
  response_mode: string;
  allowed_fields: string[];
  created_at: string;
  status: string;
  response_message: string | null;
  responded_at: string | null;
  profiles: { full_name: string | null; role: string | null } | null;
  requests: { title: string | null; reference_number: string | null } | null;
  change_request_attachments?: Array<{
    attachments: AttachmentRow | null;
  }>;
};

const DASHBOARD_RECENT_REQUEST_LIMIT = 4;
const PENDING_REQUEST_STATUSES = [
  "pending_manager",
  "pending_finance",
  "pending_director",
] as const;

export async function getMyRequests(): Promise<{
  data: RequestListItem[];
  error: string | null;
}> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("requests")
    .select("id, title, amount, currency, category, reference_number, required_by, status, created_at, updated_at")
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

export async function getMyRequestDashboardSummary(): Promise<{
  data: RequestDashboardSummary;
  error: string | null;
}> {
  const supabase = await createSupabaseServerClient();
  const [
    recentResult,
    draftResult,
    pendingResult,
    approvedResult,
    rejectedResult,
    totalResult,
  ] = await Promise.all([
    supabase
      .from("requests")
      .select("id, title, amount, currency, category, reference_number, required_by, status, created_at, updated_at")
      .order("updated_at", { ascending: false })
      .limit(DASHBOARD_RECENT_REQUEST_LIMIT)
      .returns<RequestListRow[]>(),
    supabase.from("requests").select("id", { count: "exact", head: true }).eq("status", "draft"),
    supabase
      .from("requests")
      .select("id", { count: "exact", head: true })
      .in("status", [...PENDING_REQUEST_STATUSES]),
    supabase.from("requests").select("id", { count: "exact", head: true }).eq("status", "approved"),
    supabase.from("requests").select("id", { count: "exact", head: true }).eq("status", "rejected"),
    supabase.from("requests").select("id", { count: "exact", head: true }),
  ]);
  const error =
    recentResult.error ??
    draftResult.error ??
    pendingResult.error ??
    approvedResult.error ??
    rejectedResult.error ??
    totalResult.error;

  return {
    data: {
      counts: {
        draft: draftResult.count ?? 0,
        pending: pendingResult.count ?? 0,
        approved: approvedResult.count ?? 0,
        rejected: rejectedResult.count ?? 0,
        total: totalResult.count ?? 0,
      },
      recentRequests: recentResult.data?.map(mapRequestListRow) ?? [],
    },
    error: error?.message ?? null,
  };
}

export async function getMyAttentionRequests(limit?: number): Promise<{
  data: ChangeRequestDetail[];
  error: string | null;
}> {
  const supabase = await createSupabaseServerClient();
  let query = supabase
    .from("change_requests")
    .select(
      `
        id,
        request_id,
        requested_stage,
        request_type,
        message,
        response_mode,
        allowed_fields,
        created_at,
        status,
        response_message,
        responded_at,
        profiles!change_requests_requested_by_fkey(full_name, role),
        requests(title, reference_number)
      `
    )
    .eq("status", "open")
    .order("created_at", { ascending: false });

  if (limit) {
    query = query.limit(limit);
  }

  const { data, error } = await query.returns<ChangeRequestRow[]>();

  if (error) {
    return { data: [], error: error.message };
  }

  return {
    data: data.map(mapChangeRequestRow),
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

  const [
    { data: approvalSteps },
    { data: auditLogs },
    { data: comments },
    { data: attachments },
    { data: changeRequests },
  ] = await Promise.all([
    supabase
      .from("approval_steps")
      .select(
        `
          id,
          stage,
          step_order,
          status,
          assigned_approver_id,
          activated_at,
          acted_at,
          profiles!approval_steps_assigned_approver_id_fkey(full_name),
          comments!approval_steps_comment_id_fkey(
            body,
            created_at,
            profiles!comments_author_id_fkey(full_name)
          )
        `
      )
      .eq("request_id", id)
      .order("step_order", { ascending: true })
      .returns<ApprovalStepRow[]>(),
    supabase
      .from("audit_logs")
      .select(
        "id, event_type, old_state, new_state, metadata, created_at, profiles!audit_logs_actor_id_fkey(full_name)"
      )
      .eq("request_id", id)
      .order("created_at", { ascending: false })
      .returns<AuditLogRow[]>(),
    supabase
      .from("comments")
      .select("id, body, created_at, profiles!comments_author_id_fkey(full_name, role)")
      .eq("request_id", id)
      .is("approval_step_id", null)
      .order("created_at", { ascending: false })
      .returns<CommentRow[]>(),
    supabase
      .from("attachments")
      .select(
        "id, original_file_name, mime_type, file_size_bytes, created_at, profiles!attachments_uploaded_by_fkey(full_name)"
      )
      .eq("request_id", id)
      .order("created_at", { ascending: false })
      .returns<AttachmentRow[]>(),
    supabase
      .from("change_requests")
      .select(
        `
          id,
          request_id,
          requested_stage,
          request_type,
          message,
          response_mode,
          allowed_fields,
          created_at,
          status,
          response_message,
          responded_at,
          profiles!change_requests_requested_by_fkey(full_name, role),
          requests(title, reference_number),
          change_request_attachments(
            attachments(
              id,
              original_file_name,
              mime_type,
              file_size_bytes,
              created_at,
              profiles!attachments_uploaded_by_fkey(full_name)
            )
          )
        `
      )
      .eq("request_id", id)
      .order("created_at", { ascending: false })
      .returns<ChangeRequestRow[]>(),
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
        assignedApproverId: step.assigned_approver_id,
        assignedApproverName: step.profiles?.full_name ?? null,
        activatedAt: step.activated_at,
        actedAt: step.acted_at,
        approvalComment: step.comments
          ? {
              body: step.comments.body,
              createdAt: step.comments.created_at,
              authorName: step.comments.profiles?.full_name ?? null,
            }
          : null,
      })) ?? [],
    auditLogs:
      auditLogs?.map((log) => ({
        id: log.id,
        eventType: log.event_type,
        oldState: log.old_state,
        newState: log.new_state,
        createdAt: log.created_at,
        actorName: log.profiles?.full_name ?? null,
        metadata: log.metadata ?? {},
      })) ?? [],
    comments:
      comments?.map((comment) => ({
        id: comment.id,
        body: comment.body,
        createdAt: comment.created_at,
        authorName: comment.profiles?.full_name ?? null,
        authorRole: comment.profiles?.role ?? null,
      })) ?? [],
    attachments:
      attachments?.map((attachment) => ({
        id: attachment.id,
        originalFilename: attachment.original_file_name,
        mimeType: attachment.mime_type,
        fileSizeBytes: attachment.file_size_bytes,
        createdAt: attachment.created_at,
        uploaderName: attachment.profiles?.full_name ?? null,
      })) ?? [],
    activeChangeRequest: changeRequests?.find((changeRequest) => changeRequest.status === "open")
      ? mapChangeRequestRow(changeRequests.find((changeRequest) => changeRequest.status === "open")!)
      : null,
    changeRequests: changeRequests?.map(mapChangeRequestRow) ?? [],
  };
}

function mapChangeRequestRow(row: ChangeRequestRow): ChangeRequestDetail {
  return {
    id: row.id,
    requestId: row.request_id,
    requestTitle: row.requests?.title ?? null,
    requestReference: row.requests?.reference_number ?? null,
    requestedByName: row.profiles?.full_name ?? null,
    requestedByRole: row.profiles?.role ?? null,
    requestedStage: row.requested_stage,
    requestType: row.request_type,
    message: row.message,
    responseMode: row.response_mode,
    allowedFields: row.allowed_fields ?? [],
    createdAt: row.created_at,
    status: row.status,
    responseMessage: row.response_message,
    respondedAt: row.responded_at,
    responseAttachments:
      row.change_request_attachments
        ?.map((link) => link.attachments)
        .filter((attachment): attachment is AttachmentRow => Boolean(attachment))
        .map((attachment) => ({
          id: attachment.id,
          originalFilename: attachment.original_file_name,
          mimeType: attachment.mime_type,
          fileSizeBytes: attachment.file_size_bytes,
          createdAt: attachment.created_at,
          uploaderName: attachment.profiles?.full_name ?? null,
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
    referenceNumber: row.reference_number,
    requiredBy: row.required_by,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
