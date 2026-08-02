import { describe, expect, it } from "vitest";

import {
  calculateWorkflowPlan,
  draftRequestSchema,
  submitRequestSchema,
} from "../../lib/workflow/purchase-request";

describe("purchase request workflow", () => {
  it("saves a valid draft with partial data", () => {
    const result = draftRequestSchema.safeParse({
      title: "Laptop",
      currency: "EUR",
    });

    expect(result.success).toBe(true);
  });

  it("submits a $200 request through manager approval", () => {
    expect(calculateWorkflowPlan(200)).toEqual({
      status: "pending_manager",
      stages: ["manager"],
    });
  });

  it("submits a $1,500 request through manager and finance approval", () => {
    expect(calculateWorkflowPlan(1500)).toEqual({
      status: "pending_manager",
      stages: ["manager", "finance"],
    });
  });

  it("submits an $8,000 request through manager, finance, and director approval", () => {
    expect(calculateWorkflowPlan(8000)).toEqual({
      status: "pending_manager",
      stages: ["manager", "finance", "director"],
    });
  });

  it("rejects submission with missing required fields", () => {
    const result = submitRequestSchema.safeParse({
      title: "Desk",
      amount: "200",
      currency: "EUR",
    });

    expect(result.success).toBe(false);
  });

  it("rejects invalid amount values", () => {
    const result = submitRequestSchema.safeParse({
      title: "Ergonomic chair",
      businessJustification: "Team member needs a safer workstation setup.",
      amount: "0",
      currency: "EUR",
      requiredBy: "2099-01-01",
      category: "Marine supplies",
    });

    expect(result.success).toBe(false);
  });
});
