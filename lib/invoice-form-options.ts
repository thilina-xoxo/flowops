export const costCenterOptions = [
  "OPS-100 Operations",
  "FIN-210 Finance Control",
  "IT-320 Business Systems",
  "HR-430 People Operations",
  "MKT-540 Growth Marketing",
] as const;

export const departmentOptions = [
  "Operations",
  "Finance",
  "Information Technology",
  "Human Resources",
  "Marketing",
] as const;

export function generateInvoiceNumber() {
  const year = new Date().getFullYear();
  const numericPart = Math.floor(10_000_000 + Math.random() * 90_000_000);

  return `INV-${year}-${numericPart}`;
}
