import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function ApprovalsLoading() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Loading approvals</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-28 rounded-lg bg-muted" />
      </CardContent>
    </Card>
  );
}
