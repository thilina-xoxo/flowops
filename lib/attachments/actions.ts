"use server";

import { randomUUID } from "node:crypto";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import {
  attachmentBucket,
  getAttachmentExtension,
  isAllowedAttachmentMimeType,
  isMimeTypeAllowedForExtension,
  maxAttachmentBytes,
  sanitizeOriginalFilename,
} from "@/lib/validation/attachment";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type AttachmentActionState = {
  ok: boolean;
  message?: string;
  attachmentId?: string;
};

type AttachmentRpcClient = {
  rpc(
    fn: "register_request_attachment",
    args: {
      p_request_id: string;
      p_storage_path: string;
      p_original_file_name: string;
      p_mime_type: string;
      p_file_size_bytes: number;
    }
  ): Promise<{ data: string | null; error: { message: string } | null }>;
  rpc(
    fn: "delete_request_attachment",
    args: { p_attachment_id: string }
  ): Promise<{
    data: Array<{ request_id: string; storage_bucket: string; storage_path: string }> | null;
    error: { message: string } | null;
  }>;
};

type AttachmentDownloadRow = {
  id: string;
  request_id: string;
  storage_bucket: string;
  storage_path: string;
  original_file_name: string;
};

export async function uploadRequestAttachment(
  requestId: string,
  formData: FormData
): Promise<AttachmentActionState> {
  const file = formData.get("attachment");

  if (!(file instanceof File) || file.size === 0) {
    return { ok: false, message: "Choose a file to upload." };
  }

  const originalFilename = sanitizeOriginalFilename(file.name);
  const extension = getAttachmentExtension(originalFilename);

  if (!originalFilename || !extension) {
    return { ok: false, message: "Unsupported file extension." };
  }

  if (!isAllowedAttachmentMimeType(file.type)) {
    return { ok: false, message: "Unsupported file type." };
  }

  if (!isMimeTypeAllowedForExtension(file.type, extension)) {
    return { ok: false, message: "File extension does not match its MIME type." };
  }

  if (file.size > maxAttachmentBytes) {
    return { ok: false, message: "Attachment must be 5 MB or smaller." };
  }

  const storagePath = `${requestId}/${randomUUID()}.${extension}`;
  const supabase = await createSupabaseServerClient();
  const { error: uploadError } = await supabase.storage
    .from(attachmentBucket)
    .upload(storagePath, file, {
      contentType: file.type,
      upsert: false,
    });

  if (uploadError) {
    return { ok: false, message: uploadError.message };
  }

  const rpcClient = supabase as unknown as AttachmentRpcClient;
  const { data: attachmentId, error: metadataError } = await rpcClient.rpc("register_request_attachment", {
    p_request_id: requestId,
    p_storage_path: storagePath,
    p_original_file_name: originalFilename,
    p_mime_type: file.type,
    p_file_size_bytes: file.size,
  });

  if (metadataError) {
    await supabase.storage.from(attachmentBucket).remove([storagePath]);
    return { ok: false, message: metadataError.message };
  }

  revalidatePath(`/requests/${requestId}`);
  return { ok: true, message: "Attachment uploaded.", attachmentId: attachmentId ?? undefined };
}

export async function downloadRequestAttachment(attachmentId: string): Promise<void> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("attachments")
    .select("id, request_id, storage_bucket, storage_path, original_file_name")
    .eq("id", attachmentId)
    .maybeSingle()
    .returns<AttachmentDownloadRow | null>();

  if (error || !data) {
    redirect("/requests");
  }

  const { data: signedUrlData, error: signedUrlError } = await supabase.storage
    .from(data.storage_bucket)
    .createSignedUrl(data.storage_path, 60, {
      download: data.original_file_name,
    });

  if (signedUrlError || !signedUrlData?.signedUrl) {
    redirect(`/requests/${data.request_id}`);
  }

  redirect(signedUrlData.signedUrl);
}

export async function deleteRequestAttachment(
  attachmentId: string
): Promise<AttachmentActionState> {
  const supabase = await createSupabaseServerClient();
  const rpcClient = supabase as unknown as AttachmentRpcClient;
  const { data, error } = await rpcClient.rpc("delete_request_attachment", {
    p_attachment_id: attachmentId,
  });

  const deletedAttachment = data?.[0];

  if (error || !deletedAttachment) {
    return { ok: false, message: error?.message ?? "Could not delete attachment." };
  }

  const { error: storageError } = await supabase.storage
    .from(deletedAttachment.storage_bucket)
    .remove([deletedAttachment.storage_path]);

  revalidatePath(`/requests/${deletedAttachment.request_id}`);

  if (storageError) {
    return {
      ok: false,
      message:
        "Attachment metadata was deleted, but the storage object could not be removed.",
    };
  }

  return { ok: true, message: "Attachment deleted." };
}
