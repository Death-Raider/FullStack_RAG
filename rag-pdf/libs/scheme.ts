import { z } from "zod"

export const AskBody = z.object({
  question: z.string().min(1),
  docId: z.string().optional(),
})

export type AskBody = z.infer<typeof AskBody>
