import "server-only";
import { z } from "zod";
import type { Email } from "./evidence";
import { callOne } from "./one";

const MAX_RESULTS = 20;

const listSchema = z.object({
  messages: z.array(z.object({ id: z.string() })).default([]),
});
const messageSchema = z.object({
  id: z.string(),
  internalDate: z.string(),
  snippet: z.string().default(""),
  payload: z.object({
    headers: z
      .array(z.object({ name: z.string(), value: z.string() }))
      .default([]),
  }),
});

const ENTITIES: Record<string, string> = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#39;": "'",
};

/** Gmail escapes its snippets as HTML. We show and store plain text. */
const decode = (text: string) =>
  text.replace(/&(?:amp|lt|gt|quot|#39);/g, (entity) => ENTITIES[entity]);

/** One email's headers and preview. `metadata` leaves the body in Gmail. */
export async function readEmail(userId: string, id: string): Promise<Email> {
  const message = messageSchema.parse(
    await callOne(userId, "gmail", "getMessage", {
      pathParams: { userId: "me", id },
      query: {
        format: "metadata",
        metadataHeaders: ["From", "To", "Subject"],
      },
    }),
  );
  const header = (name: string) =>
    message.payload.headers.find(
      (item) => item.name.toLowerCase() === name.toLowerCase(),
    )?.value ?? "";
  return {
    id: message.id,
    from: header("From"),
    to: header("To"),
    subject: header("Subject"),
    date: new Date(Number(message.internalDate)).toISOString(),
    snippet: decode(message.snippet),
  };
}

/** Runs a query from `buildGmailQuery`. */
export async function searchEmails(
  userId: string,
  query: string,
): Promise<Email[]> {
  const { messages } = listSchema.parse(
    await callOne(userId, "gmail", "listMessages", {
      pathParams: { userId: "me" },
      query: { q: query, maxResults: String(MAX_RESULTS) },
    }),
  );
  return Promise.all(messages.map(({ id }) => readEmail(userId, id)));
}
