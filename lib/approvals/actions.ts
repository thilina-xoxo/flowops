"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { createSupabaseServerClient } from "@/lib/supabase/server";

const approveSchema = z.object({
  comment: z.string().trim().max(1000).optional(),
});

const rejectSchema = z.object({
  reason: z.string().trim().min(1, "A rejection reason is required.").max(1000),
});

export type ApprovalActionState = {
  ok: boolean;
  message?: string;
};

type ApprovalRpcClient = {
  rpc(
    fn: "approve_manager_step" | "approve_finance_step" | "approve_director_step",
    args: { p_approval_step_id: string; p_comment?: string | null }
  ): Promise<{ data: string | null; error: { message: string } | null }>;
  rpc(
    fn: "reject_manager_step" | "reject_finance_step" | "reject_director_step",
    args: { p_approval_step_id: string; p_reason: string }
  ): Promise<{ data: string | null; error: { message: string } | null }>;
};

export async function approveManagerStep(
  stepId: string,
  values: { comment?: string }
): Promise<ApprovalActionState> {
  const parsed = approveSchema.safeParse(values);

  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Invalid comment." };
  }

  const supabase = (await createSupabaseServerClient()) as unknown as ApprovalRpcClient;
  const { data, error } = await supabase.rpc("approve_manager_step", {
    p_approval_step_id: stepId,
    p_comment: parsed.data.comment || null,
  });

  if (error || !data) {
    return { ok: false, message: error?.message ?? "Could not approve request." };
  }

  revalidatePath("/approvals");
  revalidatePath(`/requests/${data}`);
  redirect(`/requests/${data}`);
}

export async function rejectManagerStep(
  stepId: string,
  values: { reason?: string }
): Promise<ApprovalActionState> {
  const parsed = rejectSchema.safeParse(values);

  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Invalid reason." };
  }

  const supabase = (await createSupabaseServerClient()) as unknown as ApprovalRpcClient;
  const { data, error } = await supabase.rpc("reject_manager_step", {
    p_approval_step_id: stepId,
    p_reason: parsed.data.reason,
  });

  if (error || !data) {
    return { ok: false, message: error?.message ?? "Could not reject request." };
  }

  revalidatePath("/approvals");
  revalidatePath(`/requests/${data}`);
  redirect(`/requests/${data}`);
}

export async function approveFinanceStep(
  stepId: string,
  values: { comment?: string }
): Promise<ApprovalActionState> {
  const parsed = approveSchema.safeParse(values);

  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Invalid comment." };
  }

  const supabase = (await createSupabaseServerClient()) as unknown as ApprovalRpcClient;
  const { data, error } = await supabase.rpc("approve_finance_step", {
    p_approval_step_id: stepId,
    p_comment: parsed.data.comment || null,
  });

  if (error || !data) {
    return { ok: false, message: error?.message ?? "Could not approve request." };
  }

  revalidatePath("/approvals");
  revalidatePath(`/requests/${data}`);
  redirect(`/requests/${data}`);
}

export async function rejectFinanceStep(
  stepId: string,
  values: { reason?: string }
): Promise<ApprovalActionState> {
  const parsed = rejectSchema.safeParse(values);

  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Invalid reason." };
  }

  const supabase = (await createSupabaseServerClient()) as unknown as ApprovalRpcClient;
  const { data, error } = await supabase.rpc("reject_finance_step", {
    p_approval_step_id: stepId,
    p_reason: parsed.data.reason,
  });

  if (error || !data) {
    return { ok: false, message: error?.message ?? "Could not reject request." };
  }

  revalidatePath("/approvals");
  revalidatePath(`/requests/${data}`);
  redirect(`/requests/${data}`);
}

export async function approveDirectorStep(
  stepId: string,
  values: { comment?: string }
): Promise<ApprovalActionState> {
  const parsed = approveSchema.safeParse(values);

  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Invalid comment." };
  }

  const supabase = (await createSupabaseServerClient()) as unknown as ApprovalRpcClient;
  const { data, error } = await supabase.rpc("approve_director_step", {
    p_approval_step_id: stepId,
    p_comment: parsed.data.comment || null,
  });

  if (error || !data) {
    return { ok: false, message: error?.message ?? "Could not approve request." };
  }

  revalidatePath("/approvals");
  revalidatePath(`/requests/${data}`);
  redirect(`/requests/${data}`);
}

export async function rejectDirectorStep(
  stepId: string,
  values: { reason?: string }
): Promise<ApprovalActionState> {
  const parsed = rejectSchema.safeParse(values);

  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Invalid reason." };
  }

  const supabase = (await createSupabaseServerClient()) as unknown as ApprovalRpcClient;
  const { data, error } = await supabase.rpc("reject_director_step", {
    p_approval_step_id: stepId,
    p_reason: parsed.data.reason,
  });

  if (error || !data) {
    return { ok: false, message: error?.message ?? "Could not reject request." };
  }

  revalidatePath("/approvals");
  revalidatePath(`/requests/${data}`);
  redirect(`/requests/${data}`);
}
