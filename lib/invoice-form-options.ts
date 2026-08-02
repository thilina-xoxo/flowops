export const costCenterOptions = [
  "HAM-110 Port Agency Hamburg",
  "OPS-220 Vessel Operations",
  "TECH-330 Ship Maintenance",
  "CREW-440 Crew Logistics",
  "DOC-550 Customs & Port Documentation",
] as const;

export const departmentOptions = [
  "Port Agency",
  "Vessel Operations",
  "Technical Services",
  "Crew Logistics",
  "Finance & Controlling",
] as const;

export function generateInvoiceNumber() {
  const year = new Date().getFullYear();
  const numericPart = Math.floor(10_000_000 + Math.random() * 90_000_000);

  return `INV-${year}-${numericPart}`;
}
