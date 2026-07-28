import { z } from "zod";

export const commentSchema = z.object({
  body: z
    .string()
    .trim()
    .min(1, "Comment text is required.")
    .max(1000, "Comment text must be 1,000 characters or fewer."),
});
