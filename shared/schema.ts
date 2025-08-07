import { sql } from "drizzle-orm";
import { pgTable, text, varchar, boolean, integer, timestamp, json } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const games = pgTable("games", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  room_code: varchar("room_code", { length: 6 }).notNull().unique(),
  host_id: varchar("host_id").notNull(),
  status: varchar("status").notNull().default("waiting"), // waiting, in_progress, ended
  current_phase: varchar("current_phase").default("day"), // day, night, voting, ended
  current_day: integer("current_day").default(1),
  phase_end_time: timestamp("phase_end_time"),
  winner: varchar("winner"), // mafia, town
  settings: json("settings").default({}),
  created_at: timestamp("created_at").default(sql`now()`),
  updated_at: timestamp("updated_at").default(sql`now()`),
});

export const players = pgTable("players", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  game_id: varchar("game_id").notNull(),
  name: text("name").notNull(),
  role: varchar("role"), // mafia, doctor, detective, civilian
  is_alive: boolean("is_alive").default(true),
  is_host: boolean("is_host").default(false),
  has_acted: boolean("has_acted").default(false),
  vote_target: varchar("vote_target"),
  action_target: varchar("action_target"),
  joined_at: timestamp("joined_at").default(sql`now()`),
});

export const game_actions = pgTable("game_actions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  game_id: varchar("game_id").notNull(),
  player_id: varchar("player_id").notNull(),
  action_type: varchar("action_type").notNull(), // kill, heal, investigate, vote
  target_id: varchar("target_id"),
  phase: varchar("phase").notNull(),
  day: integer("day").notNull(),
  created_at: timestamp("created_at").default(sql`now()`),
});

export const game_events = pgTable("game_events", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  game_id: varchar("game_id").notNull(),
  event_type: varchar("event_type").notNull(), // player_joined, player_eliminated, phase_change, game_end
  description: text("description").notNull(),
  data: json("data"),
  created_at: timestamp("created_at").default(sql`now()`),
});

// Insert schemas
export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export const insertGameSchema = createInsertSchema(games).omit({
  id: true,
  created_at: true,
  updated_at: true,
});

export const insertPlayerSchema = createInsertSchema(players).omit({
  id: true,
  joined_at: true,
});

export const insertGameActionSchema = createInsertSchema(game_actions).omit({
  id: true,
  created_at: true,
});

export const insertGameEventSchema = createInsertSchema(game_events).omit({
  id: true,
  created_at: true,
});

// Types
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

export type InsertGame = z.infer<typeof insertGameSchema>;
export type Game = typeof games.$inferSelect;

export type InsertPlayer = z.infer<typeof insertPlayerSchema>;
export type Player = typeof players.$inferSelect;

export type InsertGameAction = z.infer<typeof insertGameActionSchema>;
export type GameAction = typeof game_actions.$inferSelect;

export type InsertGameEvent = z.infer<typeof insertGameEventSchema>;
export type GameEvent = typeof game_events.$inferSelect;

// Game constants
export const ROLES = {
  MAFIA: "mafia",
  DOCTOR: "doctor",
  DETECTIVE: "detective",
  CIVILIAN: "civilian",
} as const;

export const PHASES = {
  DAY: "day",
  NIGHT: "night",
  VOTING: "voting",
  ENDED: "ended",
} as const;

export const GAME_STATUS = {
  WAITING: "waiting",
  IN_PROGRESS: "in_progress",
  ENDED: "ended",
} as const;

export type Role = typeof ROLES[keyof typeof ROLES];
export type Phase = typeof PHASES[keyof typeof PHASES];
export type GameStatus = typeof GAME_STATUS[keyof typeof GAME_STATUS];
