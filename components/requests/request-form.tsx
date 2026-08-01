"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Barcode, Search } from "lucide-react";
import { useTransition, useState } from "react";
import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type {
  RequestActionState,
  RequestFormValues,
} from "@/lib/requests/actions";
import {
  categoryOptions,
  draftRequestSchema,
} from "@/lib/validation/request";

const costCenterOptions = [
  "OPS-100 Operations",
  "FIN-210 Finance Control",
  "IT-320 Business Systems",
  "HR-430 People Operations",
  "MKT-540 Growth Marketing",
];

const departmentOptions = [
  "Operations",
  "Finance",
  "Information Technology",
  "Human Resources",
  "Marketing",
];

type RequestFormProps = {
  departmentName: string | null;
  defaultValues?: RequestFormValues;
  onSaveDraft: (values: RequestFormValues) => Promise<RequestActionState>;
  onSubmitRequest: (values: RequestFormValues) => Promise<RequestActionState>;
  submitLabel?: string;
};

export function RequestForm({
  departmentName,
  defaultValues,
  onSaveDraft,
  onSubmitRequest,
  submitLabel = "Submit for Approval",
}: RequestFormProps) {
  const [isPending, startTransition] = useTransition();
  const [actionError, setActionError] = useState<string | null>(null);
  const [invoiceNumberQuery, setInvoiceNumberQuery] = useState(
    defaultValues?.referenceNumber?.trim() ?? ""
  );
  const [showInvoiceLookup, setShowInvoiceLookup] = useState(false);
  const [scannedInvoiceNumber, setScannedInvoiceNumber] = useState<string | null>(null);
  const [departmentSelection, setDepartmentSelection] = useState(
    departmentName ?? departmentOptions[0]
  );
  const {
    formState: { errors },
    getValues,
    handleSubmit,
    register,
    setValue,
  } = useForm<RequestFormValues>({
    resolver: zodResolver(draftRequestSchema),
    defaultValues: {
      currency: "USD",
      ...defaultValues,
    },
  });
  const invoiceNumberField = register("referenceNumber");

  function scanInvoiceNumber() {
    const invoiceNumber = scannedInvoiceNumber ?? generateInvoiceNumber();

    setScannedInvoiceNumber(invoiceNumber);
    setInvoiceNumberQuery("");
    setShowInvoiceLookup(false);
    setValue("referenceNumber", invoiceNumber, { shouldDirty: true });
  }

  function runAction(action: (values: RequestFormValues) => Promise<RequestActionState>) {
    setActionError(null);
    startTransition(async () => {
      const result = await action(getValues());

      if (!result.ok) {
        setActionError(result.message ?? "The invoice could not be saved.");
      }
    });
  }

  return (
    <Card>
      <CardContent>
        <form className="grid gap-8 pt-6" onSubmit={handleSubmit(() => runAction(onSaveDraft))}>
          <FormSection
            title="Invoice details"
            description="Capture the supplier invoice and the business context reviewers need."
          >
            <div className="grid gap-2">
              <Label htmlFor="title">Invoice title <Required /></Label>
              <Input
                id="title"
                aria-invalid={Boolean(errors.title)}
                placeholder="Supplier invoice for operations software"
                {...register("title")}
              />
              <FieldError message={errors.title?.message} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="category">Invoice category <Required /></Label>
              <select
                id="category"
                className="h-8 rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                {...register("category")}
              >
                <option value="">Select invoice category</option>
                {categoryOptions.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
              <FieldError message={errors.category?.message} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="businessJustification">Business justification <Required /></Label>
              <Textarea
                id="businessJustification"
                rows={5}
                aria-invalid={Boolean(errors.businessJustification)}
                placeholder="Explain the goods or services, business purpose, and payment context."
                {...register("businessJustification")}
              />
              <FieldError message={errors.businessJustification?.message} />
            </div>
          </FormSection>

          <FormSection title="Supplier and payment information">
            <div className="grid gap-4 md:grid-cols-3">
              <div className="grid gap-2">
                <Label htmlFor="amount">Invoice amount <Required /></Label>
                <Input
                  id="amount"
                  type="number"
                  min="0"
                  step="0.01"
                  aria-invalid={Boolean(errors.amount)}
                  {...register("amount")}
                />
                <FieldError message={errors.amount?.message} />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="currency">Currency <Required /></Label>
                <Input id="currency" maxLength={3} {...register("currency")} />
                <FieldError message={errors.currency?.message} />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="supplierName">Supplier name</Label>
                <Input id="supplierName" {...register("supplierName")} />
              </div>
            </div>
            <div className="grid items-start gap-4 md:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="costCenter">Cost centre</Label>
                <select
                  id="costCenter"
                  className="h-8 rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                  {...register("costCenter")}
                >
                  <option value="">Select cost centre</option>
                  {costCenterOptions.map((costCenter) => (
                    <option key={costCenter} value={costCenter}>
                      {costCenter}
                    </option>
                  ))}
                </select>
              </div>
              <div className="relative grid gap-2">
                <Label htmlFor="referenceNumber">Invoice number</Label>
                <div className="flex w-full gap-2">
                  <Input
                    id="referenceNumber"
                    className="min-w-0 flex-1"
                    placeholder="INV-2026-00018427"
                    {...invoiceNumberField}
                    onChange={(event) => {
                      invoiceNumberField.onChange(event);
                      const typedValue = event.target.value.trim();

                      setInvoiceNumberQuery(typedValue);
                      setShowInvoiceLookup(Boolean(typedValue));
                    }}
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
                {showInvoiceLookup ? (
                  <div
                    className="absolute left-0 right-0 top-full z-10 mt-2 rounded-lg border border-dashed bg-card p-3 text-sm shadow-md ring-1 ring-foreground/10"
                  >
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Search className="size-4" aria-hidden="true" />
                      <span>Searching stored invoices for &quot;{invoiceNumberQuery}&quot;</span>
                    </div>
                    <p className="mt-2 font-medium">{invoiceNumberQuery}</p>
                  </div>
                ) : null}
              </div>
            </div>
          </FormSection>

          <FormSection title="Authorisation details">
            <div className="grid gap-4 md:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="department">Department</Label>
              <select
                id="department"
                value={departmentSelection}
                onChange={(event) => setDepartmentSelection(event.target.value)}
                className="h-8 rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                {departmentName ? (
                  <option value={departmentName}>{departmentName}</option>
                ) : null}
                {departmentOptions
                  .filter((department) => department !== departmentName)
                  .map((department) => (
                    <option key={department} value={department}>
                      {department}
                    </option>
                  ))}
              </select>
            </div>
            <div className="grid gap-2">
                <Label htmlFor="requiredBy">Payment due date <Required /></Label>
                <Input
                  id="requiredBy"
                  type="date"
                  aria-invalid={Boolean(errors.requiredBy)}
                  {...register("requiredBy")}
                />
                <FieldError message={errors.requiredBy?.message} />
              </div>
            </div>
          </FormSection>

          {actionError ? (
            <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {actionError}
            </p>
          ) : null}

          <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
            <Button type="submit" variant="outline" disabled={isPending}>
              {isPending ? "Saving..." : "Save draft"}
            </Button>
            <Button
              type="button"
              disabled={isPending}
              onClick={handleSubmit(() => runAction(onSubmitRequest))}
            >
              {isPending ? "Submitting..." : submitLabel}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

function FieldError({ message }: { message?: string }) {
  if (!message) {
    return null;
  }

  return <p className="text-sm text-destructive">{message}</p>;
}

function Required() {
  return <span className="text-destructive" aria-label="required">*</span>;
}

function generateInvoiceNumber() {
  const year = new Date().getFullYear();
  const numericPart = Math.floor(10_000_000 + Math.random() * 90_000_000);

  return `INV-${year}-${numericPart}`;
}

function FormSection({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="grid gap-4">
      <div>
        <h2 className="text-base font-semibold">{title}</h2>
        {description ? (
          <p className="mt-1 text-sm text-muted-foreground">{description}</p>
        ) : null}
      </div>
      <div className="grid gap-4">{children}</div>
    </section>
  );
}
