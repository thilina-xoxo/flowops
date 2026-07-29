import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "FlowOps",
    template: "%s | FlowOps",
  },
  description:
    "Submit, review, approve, and prepare supplier invoices for payment through a controlled and auditable process.",
  openGraph: {
    title: "FlowOps",
    description:
      "Invoice Approval Management for secure supplier invoice review and payment authorisation.",
    siteName: "FlowOps",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
