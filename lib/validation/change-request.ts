import { z } from "zod";

export const changeRequestTypes = [
  "clarification",
  "supporting_document",
  "correct_request_details",
  "additional_information",
  "other",
] as const;

export const changeResponseModes = [
  "reply_only",
  "upload_supporting_document",
  "edit_selected_fields",
  "edit_and_attach_documents",
] as const;

export const correctableRequestFields = [
  "title",
  "business_justification",
  "amount",
  "currency",
  "department",
  "required_by",
  "category",
  "supplier_name",
  "cost_center",
  "reference_number",
] as const;

export const materialRequestFields = [
  "business_justification",
  "amount",
  "currency",
  "department",
  "category",
] as const;

export const requestChangesSchema = z
  .object({
    requestType: z.enum(changeRequestTypes),
    message: z.string().trim().min(1, "A message is required.").max(1000),
    responseMode: z.enum(changeResponseModes),
    allowedFields: z.array(z.enum(correctableRequestFields)).default([]),
  })
  .superRefine((value, ctx) => {
    if (
      (value.responseMode === "edit_selected_fields" ||
        value.responseMode === "edit_and_attach_documents") &&
      value.allowedFields.length === 0
    ) {
      ctx.addIssue({
        code: "custom",
        message: "Choose at least one field the Purchasing Officer may correct.",
        path: ["allowedFields"],
      });
    }
  });

export const employeeChangeResponseSchema = z.object({
  responseMessage: z.string().trim().max(1000).optional(),
  title: z.string().trim().optional(),
  businessJustification: z.string().trim().optional(),
  amount: z.string().trim().optional(),
  currency: z.string().trim().length(3).optional(),
  requiredBy: z.string().trim().optional(),
  category: z.string().trim().optional(),
  supplierName: z.string().trim().optional(),
  costCenter: z.string().trim().optional(),
  referenceNumber: z.string().trim().optional(),
  attachmentIds: z.array(z.string().uuid()).default([]),
});
