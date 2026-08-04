import Link from "next/link";
import { Suspense } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { RequestsListLoading } from "@/components/requests/request-loading-states";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { RequestsTable } from "@/components/requests/requests-table";
import { getAuthenticatedProfile } from "@/lib/data/profiles";
import { getMyRequests } from "@/lib/data/requests";
import { cn } from "@/lib/utils";

export default async function RequestsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  return (
    <Suspense fallback={<RequestsListLoading />}>
      <RequestsContent searchParams={searchParams} />
    </Suspense>
  );
}

async function RequestsContent({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const params = await searchParams;
  const [profile, { data, error }] = await Promise.all([
    getAuthenticatedProfile(),
    getMyRequests(),
  ]);
  const canCreateInvoice = profile?.role === "employee";

  return (
    <div className="grid gap-6">
      <PageHeader
        title="My Invoices"
        description="Create, submit, and monitor maritime service invoices for HansePort port and vessel operations."
        action={canCreateInvoice ? (
          <Link href="/requests/new" className={cn(buttonVariants())}>
            Create Invoice
          </Link>
        ) : null}
      />

      <Card>
        <CardHeader>
          <CardTitle>{canCreateInvoice ? "My invoices" : "Invoice records"}</CardTitle>
        </CardHeader>
        <CardContent>
          {error ? (
            <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          ) : (
            <RequestsTable requests={data} initialStatus={params.status} />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
