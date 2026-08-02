"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { workflowRuleSchema } from "@/lib/validation/workflow-rule";

export type WorkflowRuleActionState = {
  ok: boolean;
  message?: string;
};

type WorkflowRuleRpcClient = {
  rpc(
    fn: "create_workflow_rule",
    args: {
      p_name: string;
      p_min_amount: number;
      p_max_amount: number | null;
      p_required_stages: string[];
      p_is_active: boolean;
      p_priority: number;
    }
  ): Promise<{ data: string | null; error: { message: string } | null }>;
  rpc(
    fn: "update_workflow_rule",
    args: {
      p_rule_id: string;
      p_name: string;
      p_min_amount: number;
      p_max_amount: number | null;
      p_required_stages: string[];
      p_is_active: boolean;
      p_priority: number;
    }
  ): Promise<{ data: string | null; error: { message: string } | null }>;
  rpc(
    fn: "set_workflow_rule_active",
    args: { p_rule_id: string; p_is_active: boolean }
  ): Promise<{ data: string | null; error: { message: string } | null }>;
};

export async function createWorkflowRule(
  values: Record<string, FormDataEntryValue | FormDataEntryValue[]>
): Promise<WorkflowRuleActionState> {
  const parsed = parseWorkflowRuleValues(values);

  if (!parsed.ok) {
    return parsed;
  }

  const supabase = (await createSupabaseServerClient()) as unknown as WorkflowRuleRpcClient;
  const { error } = await supabase.rpc("create_workflow_rule", {
    p_name: parsed.data.name,
    p_min_amount: parsed.data.minAmount,
    p_max_amount: parsed.data.maxAmount,
    p_required_stages: parsed.data.requiredStages,
    p_is_active: parsed.data.isActive,
    p_priority: parsed.data.priority,
  });

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/admin");
  revalidatePath("/admin/workflow-rules");
  redirect("/admin/workflow-rules");
}

export async function updateWorkflowRule(
  ruleId: string,
  values: Record<string, FormDataEntryValue | FormDataEntryValue[]>
): Promise<WorkflowRuleActionState> {
  const parsed = parseWorkflowRuleValues(values);

  if (!parsed.ok) {
    return parsed;
  }

  const supabase = (await createSupabaseServerClient()) as unknown as WorkflowRuleRpcClient;
  const { error } = await supabase.rpc("update_workflow_rule", {
    p_rule_id: ruleId,
    p_name: parsed.data.name,
    p_min_amount: parsed.data.minAmount,
    p_max_amount: parsed.data.maxAmount,
    p_required_stages: parsed.data.requiredStages,
    p_is_active: parsed.data.isActive,
    p_priority: parsed.data.priority,
  });

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/admin");
  revalidatePath("/admin/workflow-rules");
  redirect("/admin/workflow-rules");
}

export async function setWorkflowRuleActive(
  ruleId: string,
  isActive: boolean
): Promise<WorkflowRuleActionState> {
  const supabase = (await createSupabaseServerClient()) as unknown as WorkflowRuleRpcClient;
  const { error } = await supabase.rpc("set_workflow_rule_active", {
    p_rule_id: ruleId,
    p_is_active: isActive,
  });

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/admin");
  revalidatePath("/admin/workflow-rules");
  return { ok: true, message: isActive ? "Approval rule activated." : "Approval rule deactivated." };
}

function parseWorkflowRuleValues(
  values: Record<string, FormDataEntryValue | FormDataEntryValue[]>
) {
  const rawStages = Array.isArray(values.requiredStages)
    ? values.requiredStages
    : [values.requiredStages].filter(Boolean);

  const parsed = workflowRuleSchema.safeParse({
    name: String(values.name ?? ""),
    minAmount: values.minAmount,
    maxAmount: values.maxAmount,
    requiredStages: rawStages
      .map((stage) => String(stage))
      .filter(Boolean),
    isActive: values.isActive === "on" || values.isActive === "true",
    priority: values.priority,
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid approval rule.",
    } as const;
  }

  return { ok: true, data: parsed.data } as const;
}
