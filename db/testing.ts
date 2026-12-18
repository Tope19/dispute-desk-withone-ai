import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import * as schema from "./schema";

/** A real Postgres in memory with our migrations applied. Tests only. */
export async function createTestDatabase() {
  const database = drizzle(new PGlite(), { schema });
  await migrate(database, { migrationsFolder: "db/migrations" });
  return database;
}
