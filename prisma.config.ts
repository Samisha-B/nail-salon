import "dotenv/config";
import { defineConfig, env } from "prisma/config";

// Migrations use the DIRECT (session, port 5432) connection string.
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: { url: env("DIRECT_URL") },
});
