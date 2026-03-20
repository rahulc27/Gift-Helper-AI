import { pgTable, text, timestamp, uuid, boolean, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const surpriseLinksTable = pgTable("surprise_links", {
  id: uuid("id").primaryKey().defaultRandom(),
  token: text("token").unique().notNull(),
  creatorName: text("creator_name"),
  recipientName: text("recipient_name").notNull(),
  recipientEmail: text("recipient_email"),
  sessionId: text("session_id"),
  isCompleted: boolean("is_completed").default(false).notNull(),
  answers: jsonb("answers"),
  expiresAt: timestamp("expires_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertSurpriseLinkSchema = createInsertSchema(surpriseLinksTable).omit({ id: true, createdAt: true });
export type InsertSurpriseLink = z.infer<typeof insertSurpriseLinkSchema>;
export type SurpriseLink = typeof surpriseLinksTable.$inferSelect;
