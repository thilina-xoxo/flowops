import Link from "next/link";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { getAuthenticatedProfile } from "@/lib/data/profiles";
import { cn } from "@/lib/utils";

export default async function AdminLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const profile = await getAuthenticatedProfile();

  if (profile?.role !== "administrator") {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Forbidden</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4">
          <p className="text-sm text-muted-foreground">
            Administrator access is required to view this area.
          </p>
          <Link href="/dashboard" className={cn(buttonVariants({ variant: "outline" }), "w-fit")}>
            Back to dashboard
          </Link>
        </CardContent>
      </Card>
    );
  }

  return <>{children}</>;
}
