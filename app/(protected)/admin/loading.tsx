import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function AdminLoading() {
  return (
    <div className="grid gap-4">
      <div className="h-8 w-56 rounded-lg bg-muted" />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <Card key={index}>
            <CardHeader>
              <CardTitle className="h-4 w-28 rounded bg-muted" />
            </CardHeader>
            <CardContent>
              <div className="h-7 w-16 rounded bg-muted" />
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
