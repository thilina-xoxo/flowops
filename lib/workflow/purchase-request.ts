import { z } from "zod";

export const requestStatuses = [
  "draft",
  "submitted",
  "pending_manager",
  "pending_finance",
  "pending_director",
  "awaiting_employee_response",
  "approved",
  "rejected",
  "cancelled",
] as const;

export const categoryOptions = [
  "Port agency",
  "Vessel maintenance",
  "Marine supplies",
  "Bunker coordination",
  "Crew logistics",
  "Customs documentation",
  "Other maritime service",
] as const;

export type RequestStatus = (typeof requestStatuses)[number];

export type ApprovalStage = "manager" | "finance" | "director";

export type WorkflowPlan = {
  status: Extract<
    RequestStatus,
    "pending_manager" | "pending_finance" | "pending_director"
  >;
  stages: ApprovalStage[];
};

export function getTodayDateString(date = new Date()) {
  return date.toISOString().slice(0, 10);
}

export function calculateWorkflowPlan(amount: number): WorkflowPlan {
  if (amount < 500) {
    return { status: "pending_manager", stages: ["manager"] };
  }

  if (amount <= 5000) {
    return { status: "pending_manager", stages: ["manager", "finance"] };
  }

  return {
    status: "pending_manager",
    stages: ["manager", "finance", "director"],
  };
}

const optionalText = z.string().trim().optional();

const optionalValidatedText = (min: number, max: number) =>
  z
    .string()
    .trim()
    .optional()
    .refine((value) => !value || value.length >= min, {
      message: `Must contain at least ${min} characters.`,
    })
    .refine((value) => !value || value.length <= max, {
      message: `Must contain at most ${max} characters.`,
    });

const optionalPositiveAmount = z
  .string()
  .trim()
  .optional()
  .refine((value) => !value || Number(value) > 0, {
    message: "Amount must be greater than 0.",
  });

export const draftRequestSchema = z.object({
  title: optionalValidatedText(5, 120),
  businessJustification: optionalValidatedText(20, 2000),
  amount: optionalPositiveAmount,
  currency: z.string().trim().length(3).default("EUR"),
  requiredBy: optionalText,
  category: optionalText,
  supplierName: optionalText,
  costCenter: optionalText,
  referenceNumber: optionalText,
});

export const submitRequestSchema = draftRequestSchema
  .extend({
    title: z.string().trim().min(5).max(120),
    businessJustification: z.string().trim().min(20).max(2000),
    amount: z.string().trim().refine((value) => Number(value) > 0, {
      message: "Amount must be greater than 0.",
    }),
    requiredBy: z.string().min(1),
    category: z.string().trim().min(1),
  })
  .superRefine((value, ctx) => {
    if (value.requiredBy < getTodayDateString()) {
      ctx.addIssue({
        code: "custom",
        message: "Required-by date cannot be earlier than today.",
        path: ["requiredBy"],
      });
    }
  });
