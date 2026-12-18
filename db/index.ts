import "server-only";
import { drizzle, type NeonHttpDatabase } from "drizzle-orm/neon-http";
import { env } from "@/lib/env";
import * as schema from "./schema";

let database: NeonHttpDatabase<typeof schema> | undefined;

/** Connects on first use, so the app builds without a database. */
export function db() {
  return (database ??= drizzle(env().DATABASE_URL, { schema }));
}
