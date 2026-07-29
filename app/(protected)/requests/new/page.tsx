import { PageHeader } from "@/components/layout/page-header";
import { RequestForm } from "@/components/requests/request-form";
import { getAuthenticatedProfile } from "@/lib/data/profiles";
import {
  createAndSubmitRequest,
  saveDraftRequest,
} from "@/lib/requests/actions";

export default async function NewRequestPage() {
  const profile = await getAuthenticatedProfile();

  return (
    <div className="grid gap-6">
      <PageHeader
        title="New request"
        description="Create a purchase request with the business context, financial details, and timing approvers need."
      />
      <RequestForm
        departmentName={profile?.departmentName ?? null}
        onSaveDraft={saveDraftRequest}
        onSubmitRequest={createAndSubmitRequest}
      />
    </div>
  );
}
