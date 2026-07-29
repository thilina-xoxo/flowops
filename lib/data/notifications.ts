import { createSupabaseServerClient } from "@/lib/supabase/server";

export type NotificationItem = {
  id: string;
  title: string;
  message: string;
  requestId: string | null;
  createdAt: string;
  readAt: string | null;
};

type NotificationRow = {
  id: string;
  title: string;
  message: string;
  request_id: string | null;
  created_at: string;
  read_at: string | null;
};

export async function getMyNotifications(): Promise<{
  data: NotificationItem[];
  unreadCount: number;
}> {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("notifications")
    .select("id, title, message, request_id, created_at, read_at")
    .is("read_at", null)
    .order("created_at", { ascending: false })
    .limit(10)
    .returns<NotificationRow[]>();

  const notifications =
    data?.map((notification) => ({
      id: notification.id,
      title: notification.title,
      message: notification.message,
      requestId: notification.request_id,
      createdAt: notification.created_at,
      readAt: notification.read_at,
    })) ?? [];

  return {
    data: notifications,
    unreadCount: notifications.length,
  };
}
