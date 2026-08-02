import { redirect } from "next/navigation";

import { AppShell } from "@/components/app-shell/app-shell";
import { getMyNotifications } from "@/lib/data/notifications";
import { getAuthenticatedProfile } from "@/lib/data/profiles";

export const dynamic = "force-dynamic";

export default async function ProtectedLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [profile, notifications] = await Promise.all([
    getAuthenticatedProfile(),
    getMyNotifications(),
  ]);

  if (!profile) {
    redirect("/login");
  }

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
