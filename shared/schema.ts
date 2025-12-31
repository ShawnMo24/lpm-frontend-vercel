import { sql } from "drizzle-orm";
import { pgTable, text, varchar, serial, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

export const conversations = pgTable("conversations", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});

export const messages = pgTable("messages", {
  id: serial("id").primaryKey(),
  conversationId: integer("conversation_id").notNull().references(() => conversations.id, { onDelete: "cascade" }),
  role: text("role").notNull(),
  content: text("content").notNull(),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});

export const insertConversationSchema = createInsertSchema(conversations).omit({
  id: true,
  createdAt: true,
});

export const insertMessageSchema = createInsertSchema(messages).omit({
  id: true,
  createdAt: true,
});

export type Conversation = typeof conversations.$inferSelect;
export type InsertConversation = z.infer<typeof insertConversationSchema>;
export type Message = typeof messages.$inferSelect;
export type InsertMessage = z.infer<typeof insertMessageSchema>;

// Emergency Alerts Table
export const emergencyAlerts = pgTable("emergency_alerts", {
  id: serial("id").primaryKey(),
  alertId: text("alert_id").notNull().unique(),
  type: text("type").notNull(),
  message: text("message").notNull(),
  source: text("source").notNull(),
  status: text("status").notNull().default("active"),
  latitude: text("latitude"),
  longitude: text("longitude"),
  address: text("address"), // New field for street names/addresses
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});

export const insertAlertSchema = createInsertSchema(emergencyAlerts).omit({
  id: true,
  createdAt: true,
});
export type EmergencyAlert = typeof emergencyAlerts.$inferSelect;
export type InsertAlert = z.infer<typeof insertAlertSchema>;

// Responder GPS Locations
export const responderLocations = pgTable("responder_locations", {
  id: serial("id").primaryKey(),
  responderId: text("responder_id").notNull(),
  responderName: text("responder_name").notNull(),
  latitude: text("latitude").notNull(),
  longitude: text("longitude").notNull(),
  address: text("address"), // New field for street names/addresses
  status: text("status").notNull().default("available"),
  isOnDuty: integer("is_on_duty").notNull().default(1),
  lastUpdated: timestamp("last_updated").default(sql`CURRENT_TIMESTAMP`).notNull(),
});

export const insertResponderLocationSchema = createInsertSchema(responderLocations).omit({
  id: true,
  lastUpdated: true,
});
export type ResponderLocation = typeof responderLocations.$inferSelect;
export type InsertResponderLocation = z.infer<typeof insertResponderLocationSchema>;

// Quiz Results Table
export const quizResults = pgTable("quiz_results", {
  id: serial("id").primaryKey(),
  participantName: text("participant_name"),
  score: integer("score").notNull(),
  totalQuestions: integer("total_questions").notNull(),
  percentage: integer("percentage").notNull(),
  answers: text("answers").notNull(),
  completedAt: timestamp("completed_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});

export const insertQuizResultSchema = createInsertSchema(quizResults).omit({
  id: true,
  completedAt: true,
});
export type QuizResult = typeof quizResults.$inferSelect;
export type InsertQuizResult = z.infer<typeof insertQuizResultSchema>;

// Anonymous Reports (Citizens Portal)
export const anonymousReports = pgTable("anonymous_reports", {
  id: serial("id").primaryKey(),
  reportId: text("report_id").notNull().unique(),
  message: text("message").notNull(),
  category: text("category"),
  latitude: text("latitude"),
  longitude: text("longitude"),
  address: text("address"), // New field for street names/addresses
  status: text("status").notNull().default("pending"),
  assignedTo: text("assigned_to"),
  mediaUrls: text("media_urls").array(),
  mediaTypes: text("media_types").array(),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});

export const insertAnonymousReportSchema = createInsertSchema(anonymousReports).omit({
  id: true,
  createdAt: true,
});
export type AnonymousReport = typeof anonymousReports.$inferSelect;
export type InsertAnonymousReport = z.infer<typeof insertAnonymousReportSchema>;

// Danger Pings - Persistent until responder deactivates
export const dangerPings = pgTable("danger_pings", {
  id: serial("id").primaryKey(),
  pingId: text("ping_id").notNull().unique(),
  citizenId: text("citizen_id").notNull(),
  latitude: text("latitude").notNull(),
  longitude: text("longitude").notNull(),
  address: text("address"), // New field for street names/addresses
  status: text("status").notNull().default("active"),
  priority: text("priority").notNull().default("high"),
  message: text("message"),
  deactivatedBy: text("deactivated_by"),
  deactivatedAt: timestamp("deactivated_at"),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  lastPingAt: timestamp("last_ping_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});

export const insertDangerPingSchema = createInsertSchema(dangerPings).omit({
  id: true,
  createdAt: true,
  lastPingAt: true,
  deactivatedAt: true,
});
export type DangerPing = typeof dangerPings.$inferSelect;
export type InsertDangerPing = z.infer<typeof insertDangerPingSchema>;

// Dispatches - Track alert assignments to responders
export const dispatches = pgTable("dispatches", {
  id: serial("id").primaryKey(),
  dispatchId: text("dispatch_id").notNull().unique(),
  alertId: text("alert_id").notNull(),
  responderId: text("responder_id").notNull(),
  responderName: text("responder_name").notNull(),
  status: text("status").notNull().default("dispatched"),
  dispatchedAt: timestamp("dispatched_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
  acknowledgedAt: timestamp("acknowledged_at"),
  arrivedAt: timestamp("arrived_at"),
  completedAt: timestamp("completed_at"),
  notes: text("notes"),
});

export const insertDispatchSchema = createInsertSchema(dispatches).omit({
  id: true,
  dispatchedAt: true,
  acknowledgedAt: true,
  arrivedAt: true,
  completedAt: true,
});
export type Dispatch = typeof dispatches.$inferSelect;
export type InsertDispatch = z.infer<typeof insertDispatchSchema>;

// Responder Users - Login credentials for responders
export const responderUsers = pgTable("responder_users", {
  id: serial("id").primaryKey(),
  responderId: text("responder_id").notNull().unique(),
  name: text("name").notNull(),
  pin: text("pin").notNull(),
  role: text("role").notNull().default("responder"),
  isActive: integer("is_active").notNull().default(1),
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`).notNull(),
});

export const insertResponderUserSchema = createInsertSchema(responderUsers).omit({
  id: true,
  createdAt: true,
});
export type ResponderUser = typeof responderUsers.$inferSelect;
export type InsertResponderUser = z.infer<typeof insertResponderUserSchema>;
