import Link from "next/link";

import { PageHeader } from "@/components/layout/page-header";
import { WorkflowRulesTable } from "@/components/admin/workflow-rules-table";
import { buttonVariants } from "@/components/ui/button";
import { getWorkflowRules } from "@/lib/data/admin";
import { cn } from "@/lib/utils";

export default async function WorkflowRulesPage() {
  const rules = await getWorkflowRules();

  return (
    <div className="grid gap-6">
      <Link href="/admin" className="w-fit text-sm text-muted-foreground hover:underline">
        Back to administration
      </Link>
      <PageHeader
        title="Approval Rules"
        description="Active rules are evaluated by priority and amount range for future invoice submissions."
        action={
          <Link href="/admin/workflow-rules/new" className={cn(buttonVariants())}>
            New approval rule
          </Link>
        }
      />

      <WorkflowRulesTable rules={rules} />
    </div>
  );
}
