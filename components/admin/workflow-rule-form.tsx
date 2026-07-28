"use client";

import { useState, useTransition } from "react";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  createWorkflowRule,
  updateWorkflowRule,
} from "@/lib/admin/workflow-rule-actions";
import type { WorkflowRuleListItem } from "@/lib/data/admin";
import { formatStatus } from "@/lib/formatters";
import { workflowStages } from "@/lib/validation/workflow-rule";

export function WorkflowRuleForm({
  mode,
  rule,
}: {
  mode: "create" | "edit";
  rule?: WorkflowRuleListItem;
}) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function submit(formData: FormData) {
    setError(null);

    const values = {
      name: formData.get("name") ?? "",
      minAmount: formData.get("minAmount") ?? "",
      maxAmount: formData.get("maxAmount") ?? "",
      requiredStages: formData.getAll("requiredStages"),
      isActive: formData.get("isActive") ?? "false",
      priority: formData.get("priority") ?? "",
    };

    startTransition(async () => {
      const result =
        mode === "edit" && rule
          ? await updateWorkflowRule(rule.id, values)
          : await createWorkflowRule(values);

      if (!result.ok) {
        setError(result.message ?? "Could not save workflow rule.");
      }
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{mode === "edit" ? "Rule settings" : "Create rule"}</CardTitle>
      </CardHeader>
      <CardContent>
        <form action={submit} className="grid gap-5">
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Rule name" id="name">
              <Input
                id="name"
                name="name"
                required
                defaultValue={rule?.name ?? ""}
                placeholder="Executive approval threshold"
              />
            </Field>
            <Field label="Priority" id="priority">
              <Input
                id="priority"
                name="priority"
                type="number"
                min={1}
                required
                defaultValue={rule?.priority ?? 100}
              />
            </Field>
            <Field label="Minimum amount" id="minAmount">
              <Input
                id="minAmount"
                name="minAmount"
                type="number"
                min={0}
                step="0.01"
                required
                defaultValue={rule?.minAmount ?? 0}
              />
            </Field>
            <Field label="Maximum amount" id="maxAmount">
              <Input
                id="maxAmount"
                name="maxAmount"
                type="number"
                min={0}
                step="0.01"
                defaultValue={rule?.maxAmount ?? ""}
                placeholder="No upper limit"
              />
            </Field>
          </div>

          <fieldset className="grid gap-2">
            <legend className="text-sm font-medium">Required stages</legend>
            <div className="grid gap-2 sm:grid-cols-3">
              {workflowStages.map((stage) => (
                <label key={stage} className="flex items-center gap-2 rounded-lg border p-3 text-sm">
                  <input
                    type="checkbox"
                    name="requiredStages"
                    value={stage}
                    defaultChecked={rule?.requiredStages.includes(stage) ?? stage === "manager"}
                    className="size-4"
                  />
                  {formatStatus(stage)}
                </label>
              ))}
            </div>
          </fieldset>

          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              name="isActive"
              defaultChecked={rule?.isActive ?? true}
              className="size-4"
            />
            Active
          </label>

          {error ? <p className="text-sm text-destructive">{error}</p> : null}

          <Button type="submit" disabled={isPending} className="w-fit">
            {isPending ? "Saving..." : "Save rule"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

function Field({
  label,
  id,
  children,
}: {
  label: string;
  id: string;
  children: ReactNode;
}) {
  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
    </div>
  );
}
