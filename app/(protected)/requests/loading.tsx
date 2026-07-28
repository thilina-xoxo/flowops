import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function RequestsLoading() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Loading requests</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-28 rounded-lg bg-muted" />
      </CardContent>
    </Card>
  );
}
