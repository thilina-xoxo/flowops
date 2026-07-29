import Link from "next/link";

import { WorkflowRuleForm } from "@/components/admin/workflow-rule-form";

export default function NewWorkflowRulePage() {
  return (
    <div className="grid gap-6">
      <div>
        <Link href="/admin/workflow-rules" className="text-sm text-muted-foreground hover:underline">
          Back to workflow rules
        </Link>
        <h1 className="mt-2 text-2xl font-semibold tracking-normal">New workflow rule</h1>
      </div>
      <WorkflowRuleForm mode="create" />
    </div>
  );
}
