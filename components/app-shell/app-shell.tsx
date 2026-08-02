"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  ClipboardList,
  FileClock,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  ShieldCheck,
  X,
} from "lucide-react";

import { InitialsAvatar, ProductMark } from "@/components/brand/product-mark";
import { LanguageToggle } from "@/components/i18n/language-toggle";
import { NotificationsMenu } from "@/components/notifications/notifications-menu";
import { Button, buttonVariants } from "@/components/ui/button";
import type { NotificationItem } from "@/lib/data/notifications";
import type { AuthenticatedProfile } from "@/lib/data/profiles";
import { cn } from "@/lib/utils";
import { formatStatus } from "@/lib/formatters";

const baseNavItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, roles: ["all"] },
  { href: "/requests", label: "My Invoices", icon: ClipboardList, roles: ["employee"] },
  {
    href: "/approvals",
    label: "My Approvals",
    icon: ShieldCheck,
    roles: ["manager", "finance", "director"],
  },
  {
    href: "/admin/workflow-rules",
    label: "Approval Rules",
    icon: FileClock,
    roles: ["administrator"],
  },
  {
    href: "/admin",
    label: "Administration",
    icon: Settings,
    roles: ["administrator"],
  },
];

export function AppShell({
  children,
  profile,
  notifications = [],
  unreadNotificationCount = 0,
}: Readonly<{
  children: React.ReactNode;
  profile: AuthenticatedProfile | null;
  notifications?: NotificationItem[];
  unreadNotificationCount?: number;
}>) {
  const pathname = usePathname();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const navItems = baseNavItems.filter(
    (item) => item.roles.includes("all") || item.roles.includes(profile?.role ?? "")
  );

  return (
    <div className="min-h-screen bg-muted/30 text-foreground">
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 hidden bg-sidebar text-sidebar-foreground transition-[width] duration-200 lg:flex lg:flex-col",
          isCollapsed ? "w-20" : "w-64"
        )}
      >
        <div className="box-border flex h-[var(--app-header-height)] items-center justify-between gap-2 border-b border-sidebar-border px-4">
          <Link
            href="/dashboard"
            aria-label="HansePort dashboard"
            title={isCollapsed ? "HansePort" : undefined}
            className={cn("flex min-w-0 items-center", isCollapsed && "justify-center")}
          >
            <ProductMark
              compact={isCollapsed}
              subtitleClassName="text-sidebar-foreground/65"
            />
          </Link>
          {!isCollapsed ? (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              className="text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
              aria-label="Collapse sidebar"
              onClick={() => setIsCollapsed(true)}
            >
              <Menu />
            </Button>
          ) : null}
        </div>
        <div className="flex min-h-0 flex-1 flex-col border-r border-sidebar-border">
          <nav aria-label="Primary navigation" className="flex-1 space-y-1 px-3 py-4">
            {navItems.map((item) => (
              <NavLink
                key={item.href}
                item={item}
                pathname={pathname}
                isCollapsed={isCollapsed}
              />
            ))}
          </nav>
          <div className="border-t border-sidebar-border p-3">
            {isCollapsed ? (
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                className="mb-3 w-full text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                aria-label="Expand sidebar"
                onClick={() => setIsCollapsed(false)}
              >
                <Menu />
              </Button>
            ) : null}
            <UserPanel profile={profile} isCollapsed={isCollapsed} />
          </div>
        </div>
      </aside>

      <div className={cn("transition-[padding] duration-200", isCollapsed ? "lg:pl-20" : "lg:pl-64")}>
        <header className="sticky top-0 z-30 border-b bg-background/95 backdrop-blur">
          <div className="box-border flex h-[var(--app-header-height)] items-center justify-between gap-3 px-4 lg:px-6">
            <div className="flex items-center gap-3">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="lg:hidden"
                aria-label="Open navigation"
                onClick={() => setIsMenuOpen(true)}
              >
                <Menu />
              </Button>
              <div className="lg:hidden">
                <ProductMark compact />
              </div>
              <div className="hidden truncate text-sm font-medium text-muted-foreground sm:block">
                {getPageContext(pathname)}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <LanguageToggle />
              <NotificationsMenu
                notifications={notifications}
                unreadCount={unreadNotificationCount}
              />
              <form action="/logout" method="post">
                <Button type="submit" variant="outline" size="sm">
                  <LogOut />
                  Sign out
                </Button>
              </form>
            </div>
          </div>
        </header>

        {isMenuOpen ? (
          <div className="fixed inset-0 z-50 lg:hidden">
            <button
              type="button"
              className="absolute inset-0 bg-black/20"
              aria-label="Close navigation"
              onClick={() => setIsMenuOpen(false)}
            />
            <div className="relative flex h-full w-80 max-w-[86vw] flex-col border-r bg-background">
              <div className="box-border flex h-[var(--app-header-height)] items-center justify-between border-b px-4">
                <ProductMark />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Close navigation"
                  onClick={() => setIsMenuOpen(false)}
                >
                  <X />
                </Button>
              </div>
              <nav aria-label="Mobile navigation" className="flex-1 space-y-1 px-3 py-4">
                {navItems.map((item) => (
                  <NavLink
                    key={item.href}
                    item={item}
                    pathname={pathname}
                    isCollapsed={false}
                    onNavigate={() => setIsMenuOpen(false)}
                  />
                ))}
              </nav>
              <UserPanel profile={profile} isCollapsed={false} />
            </div>
          </div>
        ) : null}

        <main className="mx-auto grid w-full max-w-7xl gap-6 px-4 py-5 sm:px-5 lg:px-6 lg:py-6">
          {children}
        </main>
      </div>
    </div>
  );
}

function NavLink({
  item,
  pathname,
  isCollapsed,
  onNavigate,
}: {
  item: (typeof baseNavItems)[number];
  pathname: string;
  isCollapsed: boolean;
  onNavigate?: () => void;
}) {
  const Icon = item.icon;
  const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);

  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      title={item.label}
      aria-current={isActive ? "page" : undefined}
      className={cn(
        buttonVariants({ variant: "ghost" }),
        "h-10 w-full justify-start gap-3 px-3 text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
        isCollapsed && "justify-center px-0",
        isActive && "bg-sidebar-accent text-sidebar-accent-foreground"
      )}
    >
      <Icon aria-hidden="true" />
      {!isCollapsed ? <span>{item.label}</span> : <span className="sr-only">{item.label}</span>}
    </Link>
  );
}

function UserPanel({
  profile,
  isCollapsed,
}: {
  profile: AuthenticatedProfile | null;
  isCollapsed: boolean;
}) {
  return (
    <div className={cn("flex min-w-0 items-center gap-3", isCollapsed && "justify-center")}>
      <InitialsAvatar name={profile?.fullName} />
      {!isCollapsed ? (
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">{profile?.fullName ?? "HansePort user"}</p>
          <p className="truncate text-xs text-muted-foreground">
            {formatStatus(profile?.role ?? "User")}
          </p>
        </div>
      ) : null}
    </div>
  );
}

function getPageContext(pathname: string) {
  if (pathname.startsWith("/requests")) return "Maritime invoices and vessel support documents";
  if (pathname.startsWith("/approvals")) return "HansePort invoice approval queue";
  if (pathname.startsWith("/admin/workflow-rules")) return "Approval rule management";
  if (pathname.startsWith("/admin")) return "Administration";
  return "HansePort Marine Services GmbH";
}
