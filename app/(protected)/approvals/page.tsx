import { ApprovalsTable } from "@/components/approvals/approvals-table";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { getAssignedApprovals } from "@/lib/data/approvals";

export default async function ApprovalsPage() {
  const { data, error, role } = await getAssignedApprovals();

  return (
    <div className="grid gap-6">
      <PageHeader
        title="My Approvals"
        description={getApprovalPageDescription(role)}
      />

      <Card>
        <CardContent className="p-4 sm:p-5">
          {error ? (
            <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              Approval invoices could not be loaded. Refresh the page or try again in a moment.
            </p>
          ) : (
            <ApprovalsTable approvals={data} role={role} />
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function getApprovalPageDescription(role: string | null) {
  if (role === "manager") {
    return "Review port agency, vessel operation, and marine service invoices assigned for manager approval.";
  }

  if (role === "finance") {
    return "Validate EUR invoice, service provider, and payment details assigned for finance review.";
  }

  if (role === "director") {
    return "Review high-value maritime service invoices awaiting final authorisation.";
  }

  return "Invoices assigned to your approval stage will appear here.";
}
