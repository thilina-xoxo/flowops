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
    "Manage requests, approvals, documents, and audit history in one secure workspace.",
  openGraph: {
    title: "FlowOps",
    description:
      "Business Workflow Management for secure request and approval operations.",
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
