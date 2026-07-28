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
      <div>
        <h1 className="text-2xl font-semibold tracking-normal">New request</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Save an incomplete draft or submit a complete purchase request for
          approval.
        </p>
      </div>
      <RequestForm
        departmentName={profile?.departmentName ?? null}
        onSaveDraft={saveDraftRequest}
        onSubmitRequest={createAndSubmitRequest}
      />
    </div>
  );
}
