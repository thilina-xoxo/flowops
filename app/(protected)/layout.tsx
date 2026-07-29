import { redirect } from "next/navigation";

import { AppShell } from "@/components/app-shell/app-shell";
import { getAuthenticatedProfile } from "@/lib/data/profiles";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function ProtectedLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const profile = await getAuthenticatedProfile();

  return <AppShell profile={profile}>{children}</AppShell>;
}
