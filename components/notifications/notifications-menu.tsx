"use client";

import Link from "next/link";
import { Bell } from "lucide-react";
import { useEffect, useState, useTransition } from "react";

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
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

type NotificationRow = {
  id: string;
  title: string;
  message: string;
  request_id: string | null;
  created_at: string;
  read_at: string | null;
};

export function NotificationsMenu({
  notifications = [],
  unreadCount,
}: {
  notifications?: NotificationItem[];
  unreadCount?: number;
}) {
  const [items, setItems] = useState(notifications);
  const [isPending, startTransition] = useTransition();
  const currentUnreadCount =
    unreadCount ?? items.filter((notification) => !notification.readAt).length;

  useEffect(() => {
    let isMounted = true;

    async function loadNotifications() {
      const supabase = createSupabaseBrowserClient();
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        return;
      }

      const { data } = await supabase
        .from("notifications")
        .select("id, title, message, request_id, created_at, read_at")
        .is("read_at", null)
        .order("created_at", { ascending: false })
        .limit(10)
        .returns<NotificationRow[]>();

      if (!isMounted || !data) {
        return;
      }

      setItems(
        data.map((notification) => ({
          id: notification.id,
          title: notification.title,
          message: notification.message,
          requestId: notification.request_id,
          createdAt: notification.created_at,
          readAt: notification.read_at,
        }))
      );
    }

    void loadNotifications();

    return () => {
      isMounted = false;
    };
  }, []);

  function handleMarkRead(notificationId: string) {
    setItems((current) =>
      current.filter((notification) => notification.id !== notificationId)
    );

    startTransition(async () => {
      await markNotificationRead(notificationId);
    });
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button type="button" variant="outline" size="icon-sm" className="relative" />}
      >
        <Bell />
        <span className="sr-only">Notifications</span>
        {currentUnreadCount > 0 ? (
          <span className="absolute -right-1 -top-1 flex size-4 items-center justify-center rounded-full bg-primary text-[10px] text-primary-foreground">
            {currentUnreadCount}
          </span>
        ) : null}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Notifications</DropdownMenuLabel>
          <DropdownMenuSeparator />
          {items.length ? (
            items.map((notification) => (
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
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      disabled={isPending}
                      onClick={() => handleMarkRead(notification.id)}
                    >
                        Read
                    </Button>
                  ) : null}
                </div>
                {notification.requestId ? (
                  <Link
                    href={`/requests/${notification.requestId}`}
                    className="text-xs font-medium text-primary hover:underline"
                  >
                    Open invoice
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
