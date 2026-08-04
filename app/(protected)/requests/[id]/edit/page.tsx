import { notFound } from "next/navigation";
import { Suspense } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { RequestForm } from "@/components/requests/request-form";
import { RequestFormLoading } from "@/components/requests/request-loading-states";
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
  return (
    <Suspense fallback={<RequestFormLoading />}>
      <EditRequestContent params={params} />
    </Suspense>
  );
}

async function EditRequestContent({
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
      <PageHeader
        title="Edit invoice draft"
        description="Update this draft before it is submitted for approval."
      />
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
        submitLabel="Submit for Approval"
      />
    </div>
  );
}
