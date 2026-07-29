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
import { Button, buttonVariants } from "@/components/ui/button";
import type { AuthenticatedProfile } from "@/lib/data/profiles";
import { cn } from "@/lib/utils";
import { formatStatus } from "@/lib/formatters";

const baseNavItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, roles: ["all"] },
  { href: "/requests", label: "Requests", icon: ClipboardList, roles: ["all"] },
  {
    href: "/approvals",
    label: "Approvals",
    icon: ShieldCheck,
    roles: ["manager", "finance", "director"],
  },
  {
    href: "/admin/workflow-rules",
    label: "Workflow Rules",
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
}: Readonly<{ children: React.ReactNode; profile: AuthenticatedProfile | null }>) {
  const pathname = usePathname();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const navItems = baseNavItems.filter(
    (item) => item.roles.includes("all") || item.roles.includes(profile?.role ?? "")
  );

  return (
    <div className="min-h-screen bg-muted/30 text-foreground">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 border-r bg-background lg:flex lg:flex-col">
        <div className="border-b px-4 py-4">
          <Link href="/dashboard" aria-label="FlowOps dashboard">
            <ProductMark />
          </Link>
        </div>
        <nav aria-label="Primary navigation" className="flex-1 space-y-1 px-3 py-4">
          {navItems.map((item) => (
            <NavLink key={item.href} item={item} pathname={pathname} />
          ))}
        </nav>
        <UserPanel profile={profile} />
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 border-b bg-background/95 backdrop-blur">
          <div className="flex min-h-14 items-center justify-between gap-3 px-4 lg:px-6">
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
              <div className="hidden text-sm text-muted-foreground sm:block">
                Manage requests, approvals, documents, and audit history.
              </div>
            </div>
            <form action="/logout" method="post">
              <Button type="submit" variant="outline" size="sm">
                <LogOut />
                Sign out
              </Button>
            </form>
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
              <div className="flex items-center justify-between border-b px-4 py-4">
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
                    onNavigate={() => setIsMenuOpen(false)}
                  />
                ))}
              </nav>
              <UserPanel profile={profile} />
            </div>
          </div>
        ) : null}

        <main className="mx-auto grid w-full max-w-7xl gap-6 px-4 py-6 lg:px-6">
          {children}
        </main>
      </div>
    </div>
  );
}

function NavLink({
  item,
  pathname,
  onNavigate,
}: {
  item: (typeof baseNavItems)[number];
  pathname: string;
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
        "h-10 w-full justify-start gap-3 px-3",
        isActive && "bg-secondary text-secondary-foreground"
      )}
    >
      <Icon aria-hidden="true" />
      <span>{item.label}</span>
    </Link>
  );
}

function UserPanel({ profile }: { profile: AuthenticatedProfile | null }) {
  return (
    <div className="border-t p-4">
      <div className="flex min-w-0 items-center gap-3">
        <InitialsAvatar name={profile?.fullName} />
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">{profile?.fullName ?? "FlowOps user"}</p>
          <p className="truncate text-xs text-muted-foreground">
            {formatStatus(profile?.role ?? "User")}
          </p>
        </div>
      </div>
    </div>
  );
}
