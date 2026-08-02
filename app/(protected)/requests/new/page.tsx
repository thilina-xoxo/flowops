import Link from "next/link";

import { PageHeader } from "@/components/layout/page-header";
import { RequestForm } from "@/components/requests/request-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { getAuthenticatedProfile } from "@/lib/data/profiles";
import {
  createAndSubmitRequest,
  saveDraftRequest,
} from "@/lib/requests/actions";
import { cn } from "@/lib/utils";

export default async function NewRequestPage() {
  const profile = await getAuthenticatedProfile();
  const canCreateInvoice = profile?.role === "employee";

  if (!canCreateInvoice) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Invoice creation unavailable</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4">
          <p className="text-sm text-muted-foreground">
            Only Purchasing Officers can create invoice submissions.
          </p>
          <Link href="/dashboard" className={cn(buttonVariants({ variant: "outline" }), "w-fit")}>
            Back to dashboard
          </Link>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid gap-6">
      <PageHeader
        title="Create Invoice"
        description="Enter maritime service provider, vessel-operation, payment, and supporting document details for approval."
      />
      <RequestForm
        departmentName={profile?.departmentName ?? null}
        onSaveDraft={saveDraftRequest}
        onSubmitRequest={createAndSubmitRequest}
        submitLabel="Submit for Approval"
      />
    </div>
  );
}
