import { defineConfig } from "drizzle-kit";

export default defineConfig({
  schema: "./shared/schema.ts",   // path to your schema file
  out: "./drizzle/migrations",    // where migrations will be generated
  dialect: "sqlite",              // <-- REQUIRED
  dbCredentials: {
    url: "./sqlite.db",           // path to your SQLite file
  },
});
