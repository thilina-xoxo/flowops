import Link from "next/link";

import { WorkflowRulesTable } from "@/components/admin/workflow-rules-table";
import { buttonVariants } from "@/components/ui/button";
import { getWorkflowRules } from "@/lib/data/admin";
import { cn } from "@/lib/utils";

export default async function WorkflowRulesPage() {
  const rules = await getWorkflowRules();

  return (
    <div className="grid gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Link href="/admin" className="text-sm text-muted-foreground hover:underline">
            Back to admin
          </Link>
          <h1 className="mt-2 text-2xl font-semibold tracking-normal">Workflow rules</h1>
          <p className="text-sm text-muted-foreground">
            Active rules are evaluated by priority, then amount range, for future submissions.
          </p>
        </div>
        <Link href="/admin/workflow-rules/new" className={cn(buttonVariants())}>
          New rule
        </Link>
      </div>

      <WorkflowRulesTable rules={rules} />
    </div>
  );
}
