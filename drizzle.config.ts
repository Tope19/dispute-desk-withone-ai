import { defineConfig } from "drizzle-kit";

export default defineConfig({
  dialect: "postgresql",
  schema: "./db/schema.ts",
  out: "./db/migrations",
  // Empty is fine for `db:generate`, which never connects.
  dbCredentials: { url: process.env.DATABASE_URL ?? "" },
});
