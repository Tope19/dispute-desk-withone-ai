import "server-only";
import { z } from "zod";

// Events are optional: the app works without them. An empty line counts as unset.
const optionalSecret = z
  .literal("")
  .transform(() => undefined)
  .or(z.string().min(32))
  .optional();

const schema = z.object({
  DATABASE_URL: z.url(),
  SESSION_SECRET: z.string().min(32),
  ONE_CLIENT_ID: z.string().min(1),
  ONE_CLIENT_SECRET: z.string().min(1),
  ONE_CONNECT_KEY: z.string().min(1),
  ONE_REDIRECT_URI: z.url(),
  ONE_PERMISSION_SET: z.string().min(1),
  RELAY_SIGNING_SECRET: optionalSecret,
  RELAY_USER_REFERENCE: z.string().optional(),
  CRON_SECRET: optionalSecret,
});

let cached: z.infer<typeof schema> | undefined;

/** Validated on first use, so the app builds without secrets. */
export function env() {
  if (cached) return cached;
  const result = schema.safeParse(process.env);
  if (!result.success) {
    // Names only: never print the values.
    const names = result.error.issues.map((issue) => issue.path.join("."));
    throw new Error(`Missing or invalid env: ${names.join(", ")}`);
  }
  return (cached = result.data);
}
