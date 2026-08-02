"use client";

import { useState, useTransition } from "react";
import { Barcode } from "lucide-react";

import { AttachmentsSection } from "@/components/attachments/attachments-section";
import { StatusBadge } from "@/components/status/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { submitEmployeeChangeResponse } from "@/lib/change-requests/actions";
import type { ChangeRequestDetail, RequestDetail } from "@/lib/data/requests";
import { formatDateTime, formatStatus } from "@/lib/formatters";
import { costCenterOptions, generateInvoiceNumber } from "@/lib/invoice-form-options";
import { categoryOptions } from "@/lib/validation/request";

export function ChangeRequestPanel({
  changeRequest,
  request,
  isOwner,
}: {
  changeRequest: ChangeRequestDetail;
  request: RequestDetail;
  isOwner: boolean;
}) {
  const [isPending, startTransition] = useTransition();
  const [responseMessage, setResponseMessage] = useState("");
  const [fieldValues, setFieldValues] = useState(() => ({
    title: request.title ?? "",
    businessJustification: request.businessJustification ?? "",
    amount: request.amount?.toString() ?? "",
    currency: request.currency,
    requiredBy: request.requiredBy ?? "",
    category: request.category ?? "",
    supplierName: request.supplierName ?? "",
    costCenter: request.costCenter ?? "",
    referenceNumber: request.referenceNumber ?? "",
  }));
  const [attachmentIds, setAttachmentIds] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  function updateField(field: keyof typeof fieldValues, value: string) {
    setFieldValues((current) => ({ ...current, [field]: value }));
  }

  function toggleAttachment(attachmentId: string) {
    setAttachmentIds((current) =>
      current.includes(attachmentId)
        ? current.filter((currentId) => currentId !== attachmentId)
        : [...current, attachmentId]
    );
  }

  function includeUploadedAttachment(attachmentId: string) {
    setAttachmentIds((current) =>
      current.includes(attachmentId) ? current : [...current, attachmentId]
    );
  }

  function submitResponse() {
    setError(null);
    setMessage(null);

    startTransition(async () => {
      const result = await submitEmployeeChangeResponse(changeRequest.id, {
        responseMessage,
        ...fieldValues,
        attachmentIds,
      });

      if (!result.ok) {
        setError(result.message ?? "Could not submit response.");
        return;
      }

      setMessage(result.message ?? "Response submitted.");
    });
  }

  const canAttach =
    changeRequest.responseMode === "upload_supporting_document" ||
    changeRequest.responseMode === "edit_and_attach_documents";
  const canEdit =
    changeRequest.responseMode === "edit_selected_fields" ||
    changeRequest.responseMode === "edit_and_attach_documents";

  return (
    <section className="grid gap-4 rounded-xl border bg-card p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-base font-semibold">Additional information required</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {changeRequest.requestedByName ?? "Reviewer"} requested a response on{" "}
            {formatDateTime(changeRequest.createdAt)}.
          </p>
        </div>
        <StatusBadge status="awaiting_employee_response" />
      </div>

      <div className="grid gap-3 rounded-lg border bg-muted/30 p-3 text-sm">
        <dl className="grid gap-3 sm:grid-cols-3">
          <div>
            <dt className="text-muted-foreground">Reviewer</dt>
            <dd className="font-medium">
              {changeRequest.requestedByName ?? "Unknown"} ·{" "}
              {formatStatus(changeRequest.requestedByRole ?? changeRequest.requestedStage)}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Information type</dt>
            <dd className="font-medium">{formatStatus(changeRequest.requestType)}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Allowed response</dt>
            <dd className="font-medium">{formatStatus(changeRequest.responseMode)}</dd>
          </div>
        </dl>
        <p className="leading-6">{changeRequest.message}</p>
      </div>

      {isOwner ? (
        <div className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor={`${changeRequest.id}-response`}>Purchasing Officer response</Label>
            <Textarea
              id={`${changeRequest.id}-response`}
              value={responseMessage}
              onChange={(event) => setResponseMessage(event.target.value)}
              rows={4}
              maxLength={1000}
              placeholder="Add your response for the reviewer."
            />
          </div>

          {canEdit ? (
            <div className="grid gap-4 rounded-lg border p-3">
              <p className="text-sm font-medium">Permitted field corrections</p>
              <CorrectionFields
                allowedFields={changeRequest.allowedFields}
                values={fieldValues}
                onChange={updateField}
              />
            </div>
          ) : null}

          {canAttach ? (
            <div className="grid gap-4 rounded-lg border p-3">
              <div>
                <p className="text-sm font-medium">Response attachments</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {canEdit
                    ? "Upload supporting documents and correct only the permitted invoice fields."
                    : "Upload supporting documents for the reviewer. Field corrections are not enabled for this request."}
                </p>
              </div>
              <AttachmentsSection
                requestId={request.id}
                attachments={request.attachments}
                canDelete={false}
                onAttachmentUploaded={includeUploadedAttachment}
              />
              {attachmentIds.length ? (
                <p className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-700">
                  {attachmentIds.length} uploaded document
                  {attachmentIds.length === 1 ? "" : "s"} will be included with this response.
                </p>
              ) : null}
              {request.attachments.length ? (
                <div className="grid gap-2">
                  <p className="text-sm text-muted-foreground">
                    Select any uploaded documents that should be linked to this response.
                  </p>
                  {request.attachments.map((attachment) => (
                    <label key={attachment.id} className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={attachmentIds.includes(attachment.id)}
                        onChange={() => toggleAttachment(attachment.id)}
                      />
                      {attachment.originalFilename}
                    </label>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">No uploaded attachments yet.</p>
              )}
            </div>
          ) : null}

          <div className="flex flex-wrap items-center gap-3">
            <Button type="button" disabled={isPending} onClick={submitResponse}>
              {isPending ? "Submitting..." : "Submit response"}
            </Button>
            {error ? <span className="text-sm text-destructive">{error}</span> : null}
            {message ? <span className="text-sm text-emerald-600">{message}</span> : null}
          </div>
        </div>
      ) : null}
    </section>
  );
}

function CorrectionFields({
  allowedFields,
  values,
  onChange,
}: {
  allowedFields: string[];
  values: {
    title: string;
    businessJustification: string;
    amount: string;
    currency: string;
    requiredBy: string;
    category: string;
    supplierName: string;
    costCenter: string;
    referenceNumber: string;
  };
  onChange: (field: keyof typeof values, value: string) => void;
}) {
  const [scannedInvoiceNumber, setScannedInvoiceNumber] = useState<string | null>(null);

  function scanInvoiceNumber() {
    const invoiceNumber = scannedInvoiceNumber ?? generateInvoiceNumber();

    setScannedInvoiceNumber(invoiceNumber);
    onChange("referenceNumber", invoiceNumber);
  }

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {allowedFields.includes("title") ? (
        <Field label="Title" value={values.title} onChange={(value) => onChange("title", value)} />
      ) : null}
      {allowedFields.includes("amount") ? (
        <Field
          label="Invoice amount"
          type="number"
          value={values.amount}
          onChange={(value) => onChange("amount", value)}
        />
      ) : null}
      {allowedFields.includes("currency") ? (
        <Field
          label="Currency"
          value={values.currency}
          onChange={(value) => onChange("currency", value)}
        />
      ) : null}
      {allowedFields.includes("required_by") ? (
        <Field
          label="Payment due date"
          type="date"
          value={values.requiredBy}
          onChange={(value) => onChange("requiredBy", value)}
        />
      ) : null}
      {allowedFields.includes("category") ? (
        <SelectField
          label="Category"
          value={values.category}
          options={categoryOptions}
          onChange={(value) => onChange("category", value)}
        />
      ) : null}
      {allowedFields.includes("supplier_name") ? (
        <Field
          label="Supplier name"
          value={values.supplierName}
          onChange={(value) => onChange("supplierName", value)}
        />
      ) : null}
      {allowedFields.includes("cost_center") ? (
        <SelectField
          label="Cost centre"
          value={values.costCenter}
          options={costCenterOptions}
          onChange={(value) => onChange("costCenter", value)}
        />
      ) : null}
      {allowedFields.includes("reference_number") ? (
        <div className="grid gap-2">
          <Label htmlFor="correction-invoice-number">Invoice number</Label>
          <div className="flex w-full gap-2">
            <Input
              id="correction-invoice-number"
              className="min-w-0 flex-1"
              value={values.referenceNumber}
              placeholder="INV-2026-00018427"
              onChange={(event) => onChange("referenceNumber", event.target.value)}
            />
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Scan invoice barcode"
              onClick={scanInvoiceNumber}
            >
              <Barcode aria-hidden="true" />
            </Button>
          </div>
        </div>
      ) : null}
      {allowedFields.includes("department") ? (
        <p className="rounded-lg border bg-muted/30 p-3 text-sm text-muted-foreground md:col-span-2">
          Department will be refreshed from your authenticated Purchasing Officer profile.
        </p>
      ) : null}
      {allowedFields.includes("business_justification") ? (
        <div className="grid gap-2 md:col-span-2">
          <Label htmlFor="correction-business-justification">Business justification</Label>
          <Textarea
            id="correction-business-justification"
            value={values.businessJustification}
            rows={4}
            onChange={(event) => onChange("businessJustification", event.target.value)}
          />
        </div>
      ) : null}
    </div>
  );
}

function SelectField({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: readonly string[];
  onChange: (value: string) => void;
}) {
  const id = `correction-${label.toLowerCase().replaceAll(" ", "-")}`;

  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{label}</Label>
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-8 rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <option value="">Select {label.toLowerCase()}</option>
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </div>
  );
}

function Field({
  label,
  value,
  type = "text",
  onChange,
}: {
  label: string;
  value: string;
  type?: string;
  onChange: (value: string) => void;
}) {
  const id = `correction-${label.toLowerCase().replaceAll(" ", "-")}`;

  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  );
}
