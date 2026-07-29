import { ApprovalsTable } from "@/components/approvals/approvals-table";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getAssignedApprovals } from "@/lib/data/approvals";
import { formatStatus } from "@/lib/formatters";

export default async function ApprovalsPage() {
  const { data, error, role } = await getAssignedApprovals();
  const roleLabel = role ? formatStatus(role) : "approval";

  return (
    <div className="grid gap-6">
      <PageHeader
        title={getApprovalPageTitle(role)}
        description={
          role
            ? `${roleLabel} decisions assigned to you, with invoice context and supporting records.`
            : "No approval queue is assigned to your role."
        }
      />

      <Card>
        <CardHeader>
          <CardTitle>{getApprovalSectionTitle(role, roleLabel)}</CardTitle>
        </CardHeader>
        <CardContent>
          {error ? (
            <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          ) : (
            <ApprovalsTable approvals={data} />
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function getApprovalPageTitle(role: string | null) {
  if (role === "manager") return "Manager Approvals";
  if (role === "finance") return "Finance Review Queue";
  if (role === "director") return "High-Value Approvals";
  return "Approvals";
}

function getApprovalSectionTitle(role: string | null, roleLabel: string) {
  if (role === "manager") return "Invoices requiring review";
  if (role === "finance") return "Invoices awaiting finance validation";
  if (role === "director") return "High-value invoices requiring approval";
  return `Assigned ${roleLabel} approvals`;
}
