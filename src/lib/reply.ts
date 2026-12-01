// What a visitor can send from a shared page to its owner: answers they filled in, and a photo they took.
// Checked on the server; the page's own code can only suggest answers (see components/app/visitor-tools).

import { z } from "zod";

export const REPLY_LIMITS = {
  answers: 20,
  question: 120,
  answer: 1000,
  /** Characters in the photo's data address. About 1.5 MB of JPEG, and under the server's 4.5 MB request limit. */
  photo: 2_100_000,
} as const;

const PHOTO_START = "data:image/jpeg;base64,";

const answer = z.object({
  question: z.string().trim().min(1).max(REPLY_LIMITS.question),
  answer: z.string().trim().min(1).max(REPLY_LIMITS.answer),
});
export type Answer = z.output<typeof answer>;

export const replySchema = z
  .object({
    answers: z.array(answer).max(REPLY_LIMITS.answers),
    photo: z
      .string()
      .max(REPLY_LIMITS.photo, "Photo bahut badi hai. Nayi photo lekar phir bhejiye.")
      .regex(/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/, "Yeh photo nahi bheji ja sakti.")
      .optional(),
  })
  .refine((reply) => reply.answers.length > 0 || reply.photo, "Pehle kuch likhiye ya photo jodiye.");
export type Reply = z.output<typeof replySchema>;

/** The photo's bytes. */
export const photoBytes = (photo: string) => Buffer.from(photo.slice(PHOTO_START.length), "base64");

/** Answers suggested by a page, cut down to what can be sent. Anything malformed is left out. */
export function readAnswers(value: unknown): Answer[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => {
      const { question, answer: text } = (item ?? {}) as Record<string, unknown>;
      return {
        question: typeof question === "string" ? question.trim().slice(0, REPLY_LIMITS.question) : "",
        answer: typeof text === "string" ? text.trim().slice(0, REPLY_LIMITS.answer) : "",
      };
    })
    .filter((item) => item.question && item.answer)
    .slice(0, REPLY_LIMITS.answers);
}
