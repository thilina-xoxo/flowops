import { z } from "zod";

export const workflowStages = ["manager", "finance", "director"] as const;

export const workflowRuleSchema = z
  .object({
    name: z.string().trim().min(2, "Name must be at least 2 characters.").max(120),
    minAmount: z.coerce
      .number()
      .min(0, "Minimum amount must be greater than or equal to 0."),
    maxAmount: z.preprocess(
      (value) => (value === "" || value === null ? null : value),
      z.coerce.number().nullable()
    ),
    requiredStages: z
      .array(z.enum(workflowStages))
      .min(1, "At least one approval stage is required."),
    isActive: z.boolean(),
    priority: z.coerce.number().int().min(1, "Priority must be at least 1."),
  })
  .superRefine((value, context) => {
    if (value.maxAmount !== null && value.maxAmount <= value.minAmount) {
      context.addIssue({
        code: "custom",
        path: ["maxAmount"],
        message: "Maximum amount must be greater than minimum amount.",
      });
    }

    if (new Set(value.requiredStages).size !== value.requiredStages.length) {
      context.addIssue({
        code: "custom",
        path: ["requiredStages"],
        message: "Duplicate approval stages are not allowed.",
      });
    }
  });

export type WorkflowStage = (typeof workflowStages)[number];
