"use server";

import { revalidatePath } from "next/cache";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { employeeChangeResponseSchema } from "@/lib/validation/change-request";

export type ChangeRequestActionState = {
  ok: boolean;
  message?: string;
};

type ChangeRequestRpcClient = {
  rpc(
    fn: "submit_employee_change_response",
    args: {
      p_change_request_id: string;
      p_response_message?: string | null;
      p_title?: string | null;
      p_business_justification?: string | null;
      p_amount?: number | null;
      p_currency?: string | null;
      p_required_by?: string | null;
      p_category?: string | null;
      p_supplier_name?: string | null;
      p_cost_center?: string | null;
      p_reference_number?: string | null;
      p_attachment_ids?: string[];
    }
  ): Promise<{ data: string | null; error: { message: string } | null }>;
};

export async function submitEmployeeChangeResponse(
  changeRequestId: string,
  values: {
    responseMessage?: string;
    title?: string;
    businessJustification?: string;
    amount?: string;
    currency?: string;
    requiredBy?: string;
    category?: string;
    supplierName?: string;
    costCenter?: string;
    referenceNumber?: string;
    attachmentIds?: string[];
  }
): Promise<ChangeRequestActionState> {
  const parsed = employeeChangeResponseSchema.safeParse(values);

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid response.",
    };
  }

  const supabase = (await createSupabaseServerClient()) as unknown as ChangeRequestRpcClient;
  const { data, error } = await supabase.rpc("submit_employee_change_response", {
    p_change_request_id: changeRequestId,
    p_response_message: parsed.data.responseMessage || null,
    p_title: parsed.data.title || null,
    p_business_justification: parsed.data.businessJustification || null,
    p_amount: parsed.data.amount ? Number(parsed.data.amount) : null,
    p_currency: parsed.data.currency || null,
    p_required_by: parsed.data.requiredBy || null,
    p_category: parsed.data.category || null,
    p_supplier_name: parsed.data.supplierName || null,
    p_cost_center: parsed.data.costCenter || null,
    p_reference_number: parsed.data.referenceNumber || null,
    p_attachment_ids: parsed.data.attachmentIds,
  });

  if (error || !data) {
    return { ok: false, message: error?.message ?? "Could not submit response." };
  }

  revalidatePath("/dashboard");
  revalidatePath("/approvals");
  revalidatePath(`/requests/${data}`);
  revalidatePath("/", "layout");
  return { ok: true, message: "Response submitted." };
}
