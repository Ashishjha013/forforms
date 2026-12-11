import { index, pgTable, timestamp, varchar } from "drizzle-orm/pg-core";

export const revokedSessionsTable = pgTable(
  "revoked_sessions",
  {
    tokenHash: varchar("token_hash", { length: 64 }).primaryKey(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  },
  (table) => [index("revoked_sessions_expires_at_idx").on(table.expiresAt)],
);
