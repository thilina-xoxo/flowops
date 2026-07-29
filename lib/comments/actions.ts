"use server";

import { revalidatePath } from "next/cache";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { commentSchema } from "@/lib/validation/comment";

export type CommentActionState = {
  ok: boolean;
  message?: string;
};

type CommentRpcClient = {
  rpc(
    fn: "add_request_comment",
    args: { p_request_id: string; p_body: string }
  ): Promise<{ data: string | null; error: { message: string } | null }>;
};

export async function addRequestComment(
  requestId: string,
  values: { body?: string }
): Promise<CommentActionState> {
  const parsed = commentSchema.safeParse(values);

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid comment.",
    };
  }

  const supabase = (await createSupabaseServerClient()) as unknown as CommentRpcClient;
  const { error } = await supabase.rpc("add_request_comment", {
    p_request_id: requestId,
    p_body: parsed.data.body,
  });

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath(`/requests/${requestId}`);
  return { ok: true, message: "Comment added." };
}
