"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function AdminError({ reset }: { reset: () => void }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Administration could not be loaded</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-3">
        <p className="text-sm text-muted-foreground">
          Refresh the page or try again in a moment.
        </p>
        <Button type="button" variant="outline" onClick={reset} className="w-fit">
          Try again
        </Button>
      </CardContent>
    </Card>
  );
}
