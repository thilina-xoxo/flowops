import { notFound } from "next/navigation";

import { RequestForm } from "@/components/requests/request-form";
import { getAuthenticatedProfile } from "@/lib/data/profiles";
import { getRequestDetail } from "@/lib/data/requests";
import {
  submitExistingDraftRequest,
  updateDraftRequest,
} from "@/lib/requests/actions";

export default async function EditRequestPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [request, profile] = await Promise.all([
    getRequestDetail(id),
    getAuthenticatedProfile(),
  ]);

  if (request.status !== "draft" || request.requestedBy !== profile?.id) {
    notFound();
  }

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-normal">Edit draft</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Only draft requests can be edited before submission.
        </p>
      </div>
      <RequestForm
        departmentName={request.departmentName}
        defaultValues={{
          title: request.title ?? "",
          businessJustification: request.businessJustification ?? "",
          amount: request.amount?.toString() ?? "",
          currency: request.currency,
          requiredBy: request.requiredBy ?? "",
          category: request.category ?? "",
          supplierName: request.supplierName ?? "",
          costCenter: request.costCenter ?? "",
          referenceNumber: request.referenceNumber ?? "",
        }}
        onSaveDraft={updateDraftRequest.bind(null, request.id)}
        onSubmitRequest={() => submitExistingDraftRequest(request.id)}
        submitLabel="Submit draft"
      />
    </div>
  );
}
