import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

const migration = readFileSync(
  join(
    process.cwd(),
    "supabase",
    "migrations",
    "20260729000400_invoice_creation_role_restrictions.sql"
  ),
  "utf8"
);
const notificationLanguageMigration = readFileSync(
  join(
    process.cwd(),
    "supabase",
    "migrations",
    "20260729000500_invoice_notification_language.sql"
  ),
  "utf8"
);
const demoProfileMigration = readFileSync(
  join(
    process.cwd(),
    "supabase",
    "migrations",
    "20260802061000_rename_demo_profiles_for_hanseport.sql"
  ),
  "utf8"
);
const maritimeInvoiceSeedMigration = readFileSync(
  join(
    process.cwd(),
    "supabase",
    "migrations",
    "20260802062000_seed_hanseport_maritime_invoices.sql"
  ),
  "utf8"
);
const deleteUsdInvoicesMigration = readFileSync(
  join(
    process.cwd(),
    "supabase",
    "migrations",
    "20260802063000_delete_usd_invoices.sql"
  ),
  "utf8"
);

const formatter = readFileSync(join(process.cwd(), "lib", "formatters.ts"), "utf8");
const appShell = readFileSync(
  join(process.cwd(), "components", "app-shell", "app-shell.tsx"),
  "utf8"
);
const newInvoicePage = readFileSync(
  join(process.cwd(), "app", "(protected)", "requests", "new", "page.tsx"),
  "utf8"
);
const requestsPage = readFileSync(
  join(process.cwd(), "app", "(protected)", "requests", "page.tsx"),
  "utf8"
);
const requestActions = readFileSync(
  join(process.cwd(), "lib", "requests", "actions.ts"),
  "utf8"
);
const invoiceFormOptions = readFileSync(
  join(process.cwd(), "lib", "invoice-form-options.ts"),
  "utf8"
);
const purchaseRequestWorkflow = readFileSync(
  join(process.cwd(), "lib", "workflow", "purchase-request.ts"),
  "utf8"
);
const languageToggle = readFileSync(
  join(process.cwd(), "components", "i18n", "language-toggle.tsx"),
  "utf8"
);
const requestForm = readFileSync(
  join(process.cwd(), "components", "requests", "request-form.tsx"),
  "utf8"
);
const approvalActions = readFileSync(
  join(process.cwd(), "components", "approvals", "manager-approval-actions.tsx"),
  "utf8"
);
const dashboardPage = readFileSync(
  join(process.cwd(), "app", "(protected)", "dashboard", "page.tsx"),
  "utf8"
);
const approvalsData = readFileSync(
  join(process.cwd(), "lib", "data", "approvals.ts"),
  "utf8"
);
const approvalsTable = readFileSync(
  join(process.cwd(), "components", "approvals", "approvals-table.tsx"),
  "utf8"
);
const requestData = readFileSync(
  join(process.cwd(), "lib", "data", "requests.ts"),
  "utf8"
);

describe("invoice approval product mapping", () => {
  it("maps the internal employee role to Purchasing Officer in product UI", () => {
    expect(formatter).toContain('employee: "Purchasing Officer"');
    expect(formatter).toContain('approved: "Approved for Payment"');
    expect(formatter).toContain(
      'awaiting_employee_response: "Additional Information Required"'
    );
  });

  it("shows invoice navigation only to Purchasing Officers for invoice creation", () => {
    expect(appShell).toContain('label: "My Invoices"');
    expect(appShell).toContain('roles: ["employee"]');
    expect(appShell).toContain('label: "My Approvals"');
    expect(appShell).toContain('label: "Approval Rules"');
  });

  it("blocks direct invoice creation route access for non-Purchasing-Officers", () => {
    expect(newInvoicePage).toContain('profile?.role === "employee"');
    expect(newInvoicePage).toContain("Only Purchasing Officers can create invoice submissions.");
    expect(newInvoicePage).toContain("Invoice creation unavailable");
  });

  it("blocks direct invoice creation RPC usage for higher roles", () => {
    expect(migration).toContain("profile_row.role <> 'employee'");
    expect(migration).toContain("Only Purchasing Officers can create invoice submissions.");
    expect(migration).toContain('drop policy if exists "Admins can manage requests"');
    expect(requestActions).toContain('profile?.role !== "employee"');
  });

  it("uses invoice-facing creation and submission language", () => {
    expect(requestsPage).toContain("My Invoices");
    expect(requestsPage).toContain("Create Invoice");
    expect(requestForm).toContain("Invoice details");
    expect(requestForm).toContain("Submit for Approval");
  });

  it("brands the UI for HansePort maritime operations with EUR defaults", () => {
    expect(appShell).toContain("HansePort");
    expect(requestsPage).toContain("maritime service invoices");
    expect(requestForm).toContain("Service provider and payment information");
    expect(requestForm).toContain('currency: "EUR"');
    expect(requestActions).toContain('p_currency: values.currency ?? "EUR"');
    expect(purchaseRequestWorkflow).toContain('default("EUR")');
    expect(purchaseRequestWorkflow).toContain("Port agency");
    expect(invoiceFormOptions).toContain("HAM-110 Port Agency Hamburg");
    expect(languageToggle).toContain("Switch language to German");
  });

  it("renames demo profile placeholders to realistic HansePort staff names", () => {
    expect(demoProfileMigration).toContain("Klara Hoffmann");
    expect(demoProfileMigration).toContain("Markus Vogel");
    expect(demoProfileMigration).toContain("Anja Becker");
    expect(demoProfileMigration).toContain("Dr. Lena Hartmann");
    expect(demoProfileMigration).toContain("Stefan Richter");
    expect(demoProfileMigration).toContain("Low-value maritime invoice");
  });

  it("seeds realistic HansePort maritime invoices across approval levels", () => {
    const seededInvoiceReferences = maritimeInvoiceSeedMigration.match(/HPM-2026-\d{8}/g) ?? [];

    expect(new Set(seededInvoiceReferences).size).toBeGreaterThanOrEqual(10);
    expect(maritimeInvoiceSeedMigration).toContain("Pilotage launch services for MV Baltic Star");
    expect(maritimeInvoiceSeedMigration).toContain("Bunker coordination and barge agency fees");
    expect(maritimeInvoiceSeedMigration).toContain("Dry-dock support package for MV Hamburg Trader");
    expect(maritimeInvoiceSeedMigration).toContain("'pending_manager'::public.request_status");
    expect(maritimeInvoiceSeedMigration).toContain("'pending_finance'::public.request_status");
    expect(maritimeInvoiceSeedMigration).toContain("'pending_director'::public.request_status");
    expect(maritimeInvoiceSeedMigration).toContain("'EUR'");
    expect(maritimeInvoiceSeedMigration).toContain("'draft'::public.request_status");
    expect(maritimeInvoiceSeedMigration).not.toContain("invoice.status::text");
  });

  it("removes older USD invoice records from the demo database", () => {
    expect(deleteUsdInvoicesMigration).toContain("where request.currency = 'USD'");
    expect(deleteUsdInvoicesMigration).toContain("delete from public.requests");
    expect(deleteUsdInvoicesMigration).not.toContain("storage.objects");
  });

  it("shows saved invoice numbers in the My Invoices table", () => {
    expect(requestData).toContain("reference_number");
    expect(requestData).toContain("referenceNumber: row.reference_number");
    expect(requestForm).toContain("referenceNumber");
    expect(requestsPage).toContain("RequestsTable");
    expect(approvalsTable).toContain("Review Invoice");
    expect(readFileSync(join(process.cwd(), "components", "requests", "requests-table.tsx"), "utf8")).toContain("row.original.referenceNumber");
  });

  it("uses invoice-facing approval action labels", () => {
    expect(approvalActions).toContain("Approve Invoice");
    expect(approvalActions).toContain("Reject Invoice");
    expect(approvalActions).toContain("approve it for payment");
  });

  it("keeps draft invoice metrics only in the Purchasing Officer dashboard view", () => {
    expect(dashboardPage).toContain("isPurchasingOfficer ? (");
    expect(dashboardPage).toContain('label="Draft invoices"');
    expect(dashboardPage).toContain('label="Awaiting approval"');
    expect(dashboardPage).toContain('href={approverPendingStatus ? `/requests?status=${approverPendingStatus}` : "/requests"}');
    expect(dashboardPage).toContain('href="/requests?status=approved"');
    expect(dashboardPage).toContain('href="/requests?status=rejected"');
    expect(dashboardPage).not.toContain('href="/approvals?status=approved"');
    expect(dashboardPage).not.toContain('href="/approvals?status=rejected"');
  });

  it("shows only actionable invoices in the approver queue", () => {
    expect(approvalsData).toContain('.eq("status", "active")');
    expect(approvalsTable).toContain("Search invoices");
    expect(approvalsTable).toContain("Awaiting my review");
    expect(approvalsTable).toContain("No invoices awaiting your approval");
    expect(approvalsTable).not.toContain("All assigned invoices");
    expect(approvalsTable).not.toContain("Approved for payment");
  });

  it("normalizes visible notification wording to invoice terminology", () => {
    expect(notificationLanguageMigration).toContain("Invoice approved for payment");
    expect(notificationLanguageMigration).toContain("Invoice rejected");
    expect(notificationLanguageMigration).toContain("Purchasing Officer response submitted");
  });
});
