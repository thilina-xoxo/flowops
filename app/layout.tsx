import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { UiLanguageRuntime } from "@/components/i18n/ui-language-runtime";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "HansePort Invoice Control",
    template: "%s | HansePort",
  },
  description:
    "Review, approve, and prepare maritime supplier invoices for HansePort Marine Services GmbH.",
  openGraph: {
    title: "HansePort Invoice Control",
    description:
      "Invoice approval management for German port agency, vessel support, and marine service operations.",
    siteName: "HansePort Invoice Control",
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
      <body className="flex min-h-full flex-col">
        <UiLanguageRuntime />
        {children}
      </body>
    </html>
  );
}
