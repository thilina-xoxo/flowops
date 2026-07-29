import { redirect } from "next/navigation";

import { AppShell } from "@/components/app-shell/app-shell";
import { getMyNotifications } from "@/lib/data/notifications";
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

  const [profile, notifications] = await Promise.all([
    getAuthenticatedProfile(),
    getMyNotifications(),
  ]);

  return (
    <AppShell
      profile={profile}
      notifications={notifications.data}
      unreadNotificationCount={notifications.unreadCount}
    >
      {children}
    </AppShell>
  );
}
