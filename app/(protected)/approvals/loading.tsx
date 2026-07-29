import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function ApprovalsLoading() {
  return (
    <div className="grid gap-6">
      <div className="grid gap-2">
        <div className="h-7 w-40 rounded-lg bg-muted" />
        <div className="h-4 w-full max-w-md rounded-lg bg-muted" />
      </div>
      <Card>
        <CardHeader className="sr-only">
          <CardTitle>Loading approvals</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-5 p-4 sm:p-5">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="h-24 rounded-lg bg-muted" />
            <div className="h-24 rounded-lg bg-muted" />
          </div>
          <div className="h-10 rounded-lg bg-muted" />
          <div className="hidden rounded-lg border md:block">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="h-20 border-b last:border-b-0">
                <div className="h-full animate-pulse bg-muted/60" />
              </div>
            ))}
          </div>
          <div className="grid gap-3 md:hidden">
            {Array.from({ length: 3 }).map((_, index) => (
              <div key={index} className="h-40 rounded-lg bg-muted" />
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
