import { pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";

// Phase 0 test table only. The real schema comes after this check passes.
export const connectivityCheck = pgTable("connectivity_check", {
  id: serial("id").primaryKey(),
  note: text("note").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
