import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function ApprovalsLoading() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Loading approvals</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-3">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="h-14 rounded-lg bg-muted" />
        ))}
      </CardContent>
    </Card>
  );
}
