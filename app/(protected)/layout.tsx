import { redirect } from "next/navigation";

import { AppShell } from "@/components/app-shell/app-shell";
import { getAuthenticatedProfile } from "@/lib/data/profiles";

export const dynamic = "force-dynamic";

export default async function ProtectedLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const profile = await getAuthenticatedProfile();

  if (!profile) {
    redirect("/login");
  }

  return <AppShell profile={profile}>{children}</AppShell>;
}
