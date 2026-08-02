export function formatStatus(status: string) {
  const labels: Record<string, string> = {
    employee: "Purchasing Officer",
    manager: "Manager Approver",
    finance: "Finance Approver",
    director: "Director Approver",
    administrator: "Administrator",
    pending_manager: "Awaiting Manager Approval",
    pending_finance: "Awaiting Finance Review",
    pending_director: "Awaiting Director Approval",
    awaiting_employee_response: "Additional Information Required",
    approved: "Approved for Payment",
    request_submitted: "Invoice Submitted",
    draft_created: "Invoice Draft Created",
    draft_updated: "Invoice Draft Updated",
    draft_deleted: "Invoice Draft Deleted",
    changes_requested: "Information Requested",
    employee_response_submitted: "Purchasing Officer Response Submitted",
    request_returned_to_reviewer: "Invoice Returned to Reviewer",
    workflow_restarted_due_to_material_change: "Approval Restarted",
    attachment_uploaded: "Document Uploaded",
    attachment_deleted: "Document Removed",
  };

  if (labels[status]) {
    return labels[status];
  }

  return status
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export function formatDate(value: string | null) {
  if (!value) {
    return "Not set";
  }

  return new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(
    new Date(value)
  );
}

export function formatDateTime(value: string | null) {
  if (!value) {
    return "Not set";
  }

  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export function formatCurrency(amount: number | null, currency = "EUR") {
  if (amount === null) {
    return "Not set";
  }

  return new Intl.NumberFormat("en", {
    style: "currency",
    currency,
  }).format(amount);
}
