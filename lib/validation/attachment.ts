export const attachmentBucket = "request-attachments";
export const maxAttachmentBytes = 5 * 1024 * 1024;

export const allowedAttachmentMimeTypes = [
  "application/pdf",
  "image/png",
  "image/jpeg",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
] as const;

export const allowedAttachmentExtensions = [
  "pdf",
  "png",
  "jpg",
  "jpeg",
  "doc",
  "docx",
] as const;

export type AllowedAttachmentMimeType = (typeof allowedAttachmentMimeTypes)[number];
export type AllowedAttachmentExtension = (typeof allowedAttachmentExtensions)[number];

const extensionByMimeType: Record<AllowedAttachmentMimeType, AllowedAttachmentExtension[]> = {
  "application/pdf": ["pdf"],
  "image/png": ["png"],
  "image/jpeg": ["jpg", "jpeg"],
  "application/msword": ["doc"],
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": ["docx"],
};

export function getAttachmentExtension(filename: string) {
  const extension = filename.split(".").pop()?.toLowerCase();

  if (!extension || !isAllowedAttachmentExtension(extension)) {
    return null;
  }

  return extension;
}

export function isAllowedAttachmentMimeType(
  mimeType: string
): mimeType is AllowedAttachmentMimeType {
  return allowedAttachmentMimeTypes.includes(mimeType as AllowedAttachmentMimeType);
}

export function isAllowedAttachmentExtension(
  extension: string
): extension is AllowedAttachmentExtension {
  return allowedAttachmentExtensions.includes(extension as AllowedAttachmentExtension);
}

export function isMimeTypeAllowedForExtension(
  mimeType: AllowedAttachmentMimeType,
  extension: AllowedAttachmentExtension
) {
  return extensionByMimeType[mimeType].includes(extension);
}

export function sanitizeOriginalFilename(filename: string) {
  const basename = filename.split(/[/\\]/).pop()?.trim() ?? "";
  return basename.replaceAll(/[\u0000-\u001f\u007f]/g, "").slice(0, 255);
}
