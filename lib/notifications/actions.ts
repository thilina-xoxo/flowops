"use server";

import { revalidatePath } from "next/cache";

import { createSupabaseServerClient } from "@/lib/supabase/server";

type NotificationRpcClient = {
  rpc(
    fn: "mark_notification_read",
    args: { p_notification_id: string }
  ): Promise<{ data: string | null; error: { message: string } | null }>;
};

export async function markNotificationRead(notificationId: string): Promise<void> {
  const supabase = (await createSupabaseServerClient()) as unknown as NotificationRpcClient;
  await supabase.rpc("mark_notification_read", {
    p_notification_id: notificationId,
  });

  revalidatePath("/dashboard");
  revalidatePath("/", "layout");
}
