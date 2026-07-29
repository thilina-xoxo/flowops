import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function RequestsLoading() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Loading invoices</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-3">
        {Array.from({ length: 5 }).map((_, index) => (
          <div key={index} className="h-12 rounded-lg bg-muted" />
        ))}
      </CardContent>
    </Card>
  );
}
