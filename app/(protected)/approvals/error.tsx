"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function ApprovalsError({ reset }: { reset: () => void }) {
  return (
    <div className="grid gap-6">
      <div className="grid gap-2">
        <h1 className="text-2xl font-semibold tracking-normal">My Approvals</h1>
        <p className="text-sm text-muted-foreground">
          Invoices assigned to your approval stage will appear here.
        </p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Approval queue could not be loaded</CardTitle>
      </CardHeader>
        <CardContent className="grid gap-3">
          <p className="text-sm text-muted-foreground">
            Refresh the page or try again in a moment. Your approval permissions and
            invoice records have not changed.
          </p>
          <Button type="button" variant="outline" className="w-fit" onClick={reset}>
            Try again
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
