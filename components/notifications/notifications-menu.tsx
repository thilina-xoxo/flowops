"use client";

import Link from "next/link";
import { Bell } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { NotificationItem } from "@/lib/data/notifications";
import { formatDateTime } from "@/lib/formatters";
import { markNotificationRead } from "@/lib/notifications/actions";

export function NotificationsMenu({
  notifications,
  unreadCount,
}: {
  notifications: NotificationItem[];
  unreadCount: number;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button type="button" variant="outline" size="icon-sm" className="relative" />}
      >
        <Bell />
        <span className="sr-only">Notifications</span>
        {unreadCount > 0 ? (
          <span className="absolute -right-1 -top-1 flex size-4 items-center justify-center rounded-full bg-primary text-[10px] text-primary-foreground">
            {unreadCount}
          </span>
        ) : null}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Notifications</DropdownMenuLabel>
          <DropdownMenuSeparator />
          {notifications.length ? (
            notifications.map((notification) => (
              <DropdownMenuItem
                key={notification.id}
                className="grid cursor-default gap-1 whitespace-normal"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium">{notification.title}</p>
                    <p className="text-xs text-muted-foreground">{notification.message}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatDateTime(notification.createdAt)}
                    </p>
                  </div>
                  {!notification.readAt ? (
                    <form action={markNotificationRead.bind(null, notification.id)}>
                      <Button type="submit" variant="ghost" size="xs">
                        Read
                      </Button>
                    </form>
                  ) : null}
                </div>
                {notification.requestId ? (
                  <Link
                    href={`/requests/${notification.requestId}`}
                    className="text-xs font-medium text-primary hover:underline"
                  >
                    Open request
                  </Link>
                ) : null}
              </DropdownMenuItem>
            ))
          ) : (
            <DropdownMenuItem className="text-sm text-muted-foreground">
              No notifications.
            </DropdownMenuItem>
          )}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
