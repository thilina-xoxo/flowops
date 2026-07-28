import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { RequestsTable } from "@/components/requests/requests-table";
import { getMyRequests } from "@/lib/data/requests";

export default async function RequestsPage() {
  const { data, error } = await getMyRequests();

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-normal">Requests</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          View and manage your purchase request drafts and submissions.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>My purchase requests</CardTitle>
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
