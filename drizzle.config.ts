import "dotenv/config";
import { defineConfig } from "drizzle-kit";

// Migrations use the DIRECT (session pooler, port 5432) connection string.
export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dbCredentials: { url: process.env.DIRECT_URL! },
});
