import { createSupabaseServerClient } from "@/lib/supabase/server";

export type ManagerApprovalItem = {
  stepId: string;
  requestId: string;
  requestTitle: string | null;
  requesterName: string | null;
  departmentName: string | null;
  amount: number | null;
  currency: string;
  submittedAt: string | null;
  requestStatus: string;
  stage: string;
  stepStatus: string;
};

type ManagerApprovalRow = {
  id: string;
  stage: string;
  status: string;
  requests: {
    id: string;
    title: string | null;
    amount: number | null;
    currency: string;
    submitted_at: string | null;
    status: string;
    profiles: { full_name: string | null } | null;
    departments: { name: string | null } | null;
  } | null;
};

export async function getAssignedManagerApprovals(): Promise<{
  data: ManagerApprovalItem[];
  error: string | null;
}> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { data: [], error: "Authentication is required." };
  }

  const { data, error } = await supabase
    .from("approval_steps")
    .select(
      `
        id,
        stage,
        status,
        requests(
          id,
          title,
          amount,
          currency,
          submitted_at,
          status,
          profiles!requests_requested_by_fkey(full_name),
          departments(name)
        )
      `
    )
    .eq("stage", "manager")
    .eq("assigned_approver_id", user.id)
    .order("updated_at", { ascending: false })
    .returns<ManagerApprovalRow[]>();

  if (error) {
    return { data: [], error: error.message };
  }

  return {
    data: data
      .filter((row) => row.requests)
      .map((row) => ({
        stepId: row.id,
        requestId: row.requests?.id ?? "",
        requestTitle: row.requests?.title ?? null,
        requesterName: row.requests?.profiles?.full_name ?? null,
        departmentName: row.requests?.departments?.name ?? null,
        amount: row.requests?.amount ?? null,
        currency: row.requests?.currency ?? "USD",
        submittedAt: row.requests?.submitted_at ?? null,
        requestStatus: row.requests?.status ?? "unknown",
        stage: row.stage,
        stepStatus: row.status,
      })),
    error: null,
  };
}
