import Link from "next/link";
import { notFound } from "next/navigation";

import { WorkflowRuleForm } from "@/components/admin/workflow-rule-form";
import { getWorkflowRule } from "@/lib/data/admin";

export default async function EditWorkflowRulePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const rule = await getWorkflowRule(id);

  if (!rule) {
    notFound();
  }

  return (
    <div className="grid gap-6">
      <div>
        <Link href="/admin/workflow-rules" className="text-sm text-muted-foreground hover:underline">
          Back to approval rules
        </Link>
        <h1 className="mt-2 text-2xl font-semibold tracking-normal">Edit approval rule</h1>
      </div>
      <WorkflowRuleForm mode="edit" rule={rule} />
    </div>
  );
}
