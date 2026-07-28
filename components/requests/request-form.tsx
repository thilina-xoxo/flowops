"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useTransition, useState } from "react";
import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
  submitLabel = "Submit request",
}: RequestFormProps) {
  const [isPending, startTransition] = useTransition();
  const [actionError, setActionError] = useState<string | null>(null);
  const {
    formState: { errors },
    getValues,
    handleSubmit,
    register,
  } = useForm<RequestFormValues>({
    resolver: zodResolver(draftRequestSchema),
    defaultValues: {
      currency: "USD",
      ...defaultValues,
    },
  });

  function runAction(action: (values: RequestFormValues) => Promise<RequestActionState>) {
    setActionError(null);
    startTransition(async () => {
      const result = await action(getValues());

      if (!result.ok) {
        setActionError(result.message ?? "The request could not be saved.");
      }
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Purchase request</CardTitle>
      </CardHeader>
      <CardContent>
        <form className="grid gap-5" onSubmit={handleSubmit(() => runAction(onSaveDraft))}>
          <div className="grid gap-2">
            <Label htmlFor="title">Title</Label>
            <Input id="title" aria-invalid={Boolean(errors.title)} {...register("title")} />
            <FieldError message={errors.title?.message} />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="businessJustification">Business justification</Label>
            <Textarea
              id="businessJustification"
              aria-invalid={Boolean(errors.businessJustification)}
              {...register("businessJustification")}
            />
            <FieldError message={errors.businessJustification?.message} />
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <div className="grid gap-2">
              <Label htmlFor="amount">Amount</Label>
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
              <Label htmlFor="currency">Currency</Label>
              <Input id="currency" maxLength={3} {...register("currency")} />
              <FieldError message={errors.currency?.message} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="requiredBy">Required by</Label>
              <Input
                id="requiredBy"
                type="date"
                aria-invalid={Boolean(errors.requiredBy)}
                {...register("requiredBy")}
              />
              <FieldError message={errors.requiredBy?.message} />
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="department">Department</Label>
              <Input id="department" value={departmentName ?? "Not assigned"} readOnly />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="category">Category</Label>
              <select
                id="category"
                className="h-8 rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                {...register("category")}
              >
                <option value="">Select category</option>
                {categoryOptions.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
              <FieldError message={errors.category?.message} />
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <div className="grid gap-2">
              <Label htmlFor="supplierName">Supplier name</Label>
              <Input id="supplierName" {...register("supplierName")} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="costCenter">Cost center</Label>
              <Input id="costCenter" {...register("costCenter")} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="referenceNumber">Reference number</Label>
              <Input id="referenceNumber" {...register("referenceNumber")} />
            </div>
          </div>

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
