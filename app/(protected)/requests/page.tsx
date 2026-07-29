import Link from "next/link";

import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { RequestsTable } from "@/components/requests/requests-table";
import { getMyRequests } from "@/lib/data/requests";
import { cn } from "@/lib/utils";

export default async function RequestsPage() {
  const { data, error } = await getMyRequests();

  return (
    <div className="grid gap-6">
      <PageHeader
        title="Requests"
        description="Create, submit, and monitor purchase requests through their approval lifecycle."
        action={
          <Link href="/requests/new" className={cn(buttonVariants())}>
            New request
          </Link>
        }
      />

      <Card>
        <CardHeader>
          <CardTitle>My requests</CardTitle>
        </CardHeader>
        <CardContent>
          {error ? (
            <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          ) : (
            <RequestsTable requests={data} />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
