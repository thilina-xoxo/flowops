import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const foundations = [
  "Supabase clients are scaffolded.",
  "Environment variables are validated before client creation.",
  "Protected navigation shell is in place.",
  "Business workflow implementation is intentionally pending.",
];

export default function DashboardPage() {
  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-normal">Dashboard</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
          Foundation milestone placeholder. Authentication, request workflows,
          approvals, and reporting will be implemented in later milestones.
        </p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Foundation status</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="grid gap-2 text-sm text-muted-foreground">
            {foundations.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
