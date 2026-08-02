"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { z } from "zod";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getAuthenticatedProfile } from "@/lib/data/profiles";
import {
  draftRequestSchema,
  submitRequestSchema,
} from "@/lib/validation/request";

export type RequestFormValues = {
  title?: string;
  businessJustification?: string;
  amount?: string;
  currency?: string;
  requiredBy?: string;
  category?: string;
  supplierName?: string;
  costCenter?: string;
  referenceNumber?: string;
};

export type RequestActionState = {
  ok: boolean;
  message?: string;
};

type RequestRpcClient = {
  rpc(
    fn: "create_draft_request",
    args: RequestRpcArgs
  ): Promise<{ data: string | null; error: { message: string } | null }>;
  rpc(
    fn: "create_and_submit_purchase_request",
    args: RequestRpcArgs
  ): Promise<{ data: string | null; error: { message: string } | null }>;
  rpc(
    fn: "update_draft_request",
    args: RequestRpcArgs & { p_request_id: string }
  ): Promise<{ data: string | null; error: { message: string } | null }>;
  rpc(
    fn: "submit_purchase_request" | "delete_draft_request",
    args: { p_request_id: string }
  ): Promise<{ data: string | null; error: { message: string } | null }>;
};

type RequestRpcArgs = {
  p_title?: string | null;
  p_business_justification?: string | null;
  p_amount?: number | null;
  p_currency?: string;
  p_required_by?: string | null;
  p_category?: string | null;
  p_supplier_name?: string | null;
  p_cost_center?: string | null;
  p_reference_number?: string | null;
};

export async function saveDraftRequest(
  values: RequestFormValues
): Promise<RequestActionState> {
  const profile = await getAuthenticatedProfile();

  if (profile?.role !== "employee") {
    return { ok: false, message: "Only Purchasing Officers can create invoice submissions." };
  }

  const parsed = draftRequestSchema.safeParse(values);

  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Invalid invoice draft." };
  }

  const supabase = (await createSupabaseServerClient()) as unknown as RequestRpcClient;
  const { data, error } = await supabase.rpc(
    "create_draft_request",
    toRequestRpcArgs(parsed.data)
  );

  if (error || !data) {
    return { ok: false, message: error?.message ?? "Could not save invoice draft." };
  }

  revalidatePath("/requests");
  redirect(`/requests/${data}`);
}

export async function createAndSubmitRequest(
  values: RequestFormValues
): Promise<RequestActionState> {
  const profile = await getAuthenticatedProfile();

  if (profile?.role !== "employee") {
    return { ok: false, message: "Only Purchasing Officers can create invoice submissions." };
  }

  const parsed = submitRequestSchema.safeParse(values);

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid invoice.",
    };
  }

  const supabase = (await createSupabaseServerClient()) as unknown as RequestRpcClient;
  const { data, error } = await supabase.rpc(
    "create_and_submit_purchase_request",
    toRequestRpcArgs(parsed.data)
  );

  if (error || !data) {
    return { ok: false, message: error?.message ?? "Could not submit invoice." };
  }

  revalidatePath("/requests");
  redirect(`/requests/${data}`);
}

export async function updateDraftRequest(
  requestId: string,
  values: RequestFormValues
): Promise<RequestActionState> {
  const parsed = draftRequestSchema.safeParse(values);

  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Invalid draft." };
  }

  const supabase = (await createSupabaseServerClient()) as unknown as RequestRpcClient;
  const { data, error } = await supabase.rpc("update_draft_request", {
    p_request_id: requestId,
    ...toRequestRpcArgs(parsed.data),
  });

  if (error || !data) {
    return { ok: false, message: error?.message ?? "Could not update draft." };
  }

  revalidatePath("/requests");
  revalidatePath(`/requests/${requestId}`);
  redirect(`/requests/${requestId}`);
}

export async function submitExistingDraftRequest(
  requestId: string
): Promise<RequestActionState> {
  const supabase = (await createSupabaseServerClient()) as unknown as RequestRpcClient;
  const { data, error } = await supabase.rpc("submit_purchase_request", {
    p_request_id: requestId,
  });

  if (error || !data) {
    return { ok: false, message: error?.message ?? "Could not submit invoice." };
  }

  revalidatePath("/requests");
  revalidatePath(`/requests/${requestId}`);
  redirect(`/requests/${requestId}`);
}

export async function deleteDraftRequest(requestId: string): Promise<void> {
  const supabase = (await createSupabaseServerClient()) as unknown as RequestRpcClient;
  const { error } = await supabase.rpc("delete_draft_request", {
    p_request_id: requestId,
  });

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath("/requests");
  redirect("/requests");
}

function toRequestRpcArgs(
  values: z.output<typeof draftRequestSchema>
): RequestRpcArgs {
  return {
    p_title: values.title ?? null,
    p_business_justification: values.businessJustification ?? null,
    p_amount: values.amount ? Number(values.amount) : null,
    p_currency: values.currency ?? "EUR",
    p_required_by: values.requiredBy ?? null,
    p_category: values.category ?? null,
    p_supplier_name: values.supplierName ?? null,
    p_cost_center: values.costCenter ?? null,
    p_reference_number: values.referenceNumber ?? null,
  };
}
