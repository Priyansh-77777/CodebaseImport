// server/index.ts
import express2 from "express";

// server/routes.ts
import { createServer } from "http";

// shared/schema.ts
import { sql } from "drizzle-orm";
import { pgTable, text, varchar, boolean, integer, timestamp, json } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
var users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull()
});
var games = pgTable("games", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  room_code: varchar("room_code", { length: 6 }).notNull().unique(),
  host_id: varchar("host_id").notNull(),
  status: varchar("status").notNull().default("waiting"),
  // waiting, in_progress, ended
  current_phase: varchar("current_phase").default("day"),
  // day, night, voting, ended
  current_day: integer("current_day").default(1),
  phase_end_time: timestamp("phase_end_time"),
  winner: varchar("winner"),
  // mafia, town
  settings: json("settings").default({}),
  created_at: timestamp("created_at").default(sql`now()`),
  updated_at: timestamp("updated_at").default(sql`now()`)
});
var players = pgTable("players", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  game_id: varchar("game_id").notNull(),
  name: text("name").notNull(),
  role: varchar("role"),
  // mafia, doctor, detective, civilian
  is_alive: boolean("is_alive").default(true),
  is_host: boolean("is_host").default(false),
  has_acted: boolean("has_acted").default(false),
  vote_target: varchar("vote_target"),
  action_target: varchar("action_target"),
  joined_at: timestamp("joined_at").default(sql`now()`)
});
var game_actions = pgTable("game_actions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  game_id: varchar("game_id").notNull(),
  player_id: varchar("player_id").notNull(),
  action_type: varchar("action_type").notNull(),
  // kill, heal, investigate, vote
  target_id: varchar("target_id"),
  phase: varchar("phase").notNull(),
  day: integer("day").notNull(),
  created_at: timestamp("created_at").default(sql`now()`)
});
var game_events = pgTable("game_events", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  game_id: varchar("game_id").notNull(),
  event_type: varchar("event_type").notNull(),
  // player_joined, player_eliminated, phase_change, game_end
  description: text("description").notNull(),
  data: json("data"),
  created_at: timestamp("created_at").default(sql`now()`)
});
var insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true
});
var insertGameSchema = createInsertSchema(games).omit({
  id: true,
  created_at: true,
  updated_at: true
});
var insertPlayerSchema = createInsertSchema(players).omit({
  id: true,
  joined_at: true
});
var insertGameActionSchema = createInsertSchema(game_actions).omit({
  id: true,
  created_at: true
});
var insertGameEventSchema = createInsertSchema(game_events).omit({
  id: true,
  created_at: true
});
var ROLES = {
  MAFIA: "mafia",
  DOCTOR: "doctor",
  DETECTIVE: "detective",
  CIVILIAN: "civilian"
};
var PHASES = {
  DAY: "day",
  NIGHT: "night",
  VOTING: "voting",
  ENDED: "ended"
};
var GAME_STATUS = {
  WAITING: "waiting",
  IN_PROGRESS: "in_progress",
  ENDED: "ended"
};

// server/storage.ts
import { randomUUID } from "crypto";
var MemStorage = class {
  users;
  games;
  players;
  gameActions;
  gameEvents;
  constructor() {
    this.users = /* @__PURE__ */ new Map();
    this.games = /* @__PURE__ */ new Map();
    this.players = /* @__PURE__ */ new Map();
    this.gameActions = /* @__PURE__ */ new Map();
    this.gameEvents = /* @__PURE__ */ new Map();
  }
  // User methods
  async getUser(id) {
    return this.users.get(id);
  }
  async getUserByUsername(username) {
    return Array.from(this.users.values()).find(
      (user) => user.username === username
    );
  }
  async createUser(insertUser) {
    const id = randomUUID();
    const user = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }
  // Game methods
  async createGame(insertGame) {
    const id = randomUUID();
    const now = /* @__PURE__ */ new Date();
    const game = {
      ...insertGame,
      id,
      created_at: now,
      updated_at: now,
      status: GAME_STATUS.WAITING,
      current_phase: PHASES.DAY,
      current_day: 1,
      phase_end_time: null,
      winner: null,
      settings: insertGame.settings || {}
    };
    this.games.set(id, game);
    return game;
  }
  async getGame(id) {
    return this.games.get(id);
  }
  async getGameByRoomCode(roomCode) {
    return Array.from(this.games.values()).find(
      (game) => game.room_code === roomCode
    );
  }
  async updateGame(id, updates) {
    const game = this.games.get(id);
    if (!game) return void 0;
    const updatedGame = {
      ...game,
      ...updates,
      updated_at: /* @__PURE__ */ new Date()
    };
    this.games.set(id, updatedGame);
    return updatedGame;
  }
  async deleteGame(id) {
    return this.games.delete(id);
  }
  // Player methods
  async createPlayer(insertPlayer) {
    const id = randomUUID();
    const now = /* @__PURE__ */ new Date();
    const player = {
      ...insertPlayer,
      id,
      joined_at: now,
      is_alive: true,
      has_acted: false,
      vote_target: null,
      action_target: null,
      role: insertPlayer.role || null,
      is_host: insertPlayer.is_host || false
    };
    this.players.set(id, player);
    return player;
  }
  async getPlayer(id) {
    return this.players.get(id);
  }
  async getPlayersByGameId(gameId) {
    return Array.from(this.players.values()).filter(
      (player) => player.game_id === gameId
    );
  }
  async updatePlayer(id, updates) {
    const player = this.players.get(id);
    if (!player) return void 0;
    const updatedPlayer = {
      ...player,
      ...updates
    };
    this.players.set(id, updatedPlayer);
    return updatedPlayer;
  }
  async deletePlayer(id) {
    return this.players.delete(id);
  }
  // Game action methods
  async createGameAction(insertAction) {
    const id = randomUUID();
    const now = /* @__PURE__ */ new Date();
    const action = {
      ...insertAction,
      id,
      created_at: now,
      target_id: insertAction.target_id || null
    };
    this.gameActions.set(id, action);
    return action;
  }
  async getGameActionsByGameId(gameId) {
    return Array.from(this.gameActions.values()).filter(
      (action) => action.game_id === gameId
    );
  }
  // Game event methods
  async createGameEvent(insertEvent) {
    const id = randomUUID();
    const now = /* @__PURE__ */ new Date();
    const event = {
      ...insertEvent,
      id,
      created_at: now,
      data: insertEvent.data || null
    };
    this.gameEvents.set(id, event);
    return event;
  }
  async getGameEventsByGameId(gameId) {
    return Array.from(this.gameEvents.values()).filter(
      (event) => event.game_id === gameId
    );
  }
};
var storage = new MemStorage();

// server/routes.ts
import { z } from "zod";
function generateRoomCode() {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let result = "";
  for (let i = 0; i < 6; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}
function assignRoles(playerCount) {
  const roles = [];
  const mafiaCount = Math.floor(playerCount / 4) + 1;
  const doctorCount = playerCount >= 5 ? 1 : 0;
  const detectiveCount = playerCount >= 6 ? 1 : 0;
  const civilianCount = playerCount - mafiaCount - doctorCount - detectiveCount;
  for (let i = 0; i < mafiaCount; i++) roles.push(ROLES.MAFIA);
  for (let i = 0; i < doctorCount; i++) roles.push(ROLES.DOCTOR);
  for (let i = 0; i < detectiveCount; i++) roles.push(ROLES.DETECTIVE);
  for (let i = 0; i < civilianCount; i++) roles.push(ROLES.CIVILIAN);
  for (let i = roles.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [roles[i], roles[j]] = [roles[j], roles[i]];
  }
  return roles;
}
function checkWinCondition(players2) {
  const alivePlayers = players2.filter((p) => p.is_alive);
  const mafiaCount = alivePlayers.filter((p) => p.role === ROLES.MAFIA).length;
  const townCount = alivePlayers.length - mafiaCount;
  if (mafiaCount === 0) return "town";
  if (mafiaCount >= townCount) return "mafia";
  return null;
}
async function registerRoutes(app2) {
  app2.post("/api/games", async (req, res) => {
    try {
      const { hostName } = z.object({
        hostName: z.string().min(1).max(50)
      }).parse(req.body);
      let roomCode;
      let existingGame;
      do {
        roomCode = generateRoomCode();
        existingGame = await storage.getGameByRoomCode(roomCode);
      } while (existingGame);
      const game = await storage.createGame({
        room_code: roomCode,
        host_id: "",
        // Will be set when host joins
        status: GAME_STATUS.WAITING,
        current_phase: PHASES.DAY,
        current_day: 1,
        phase_end_time: null,
        winner: null,
        settings: {}
      });
      const player = await storage.createPlayer({
        game_id: game.id,
        name: hostName,
        role: null,
        is_host: true,
        is_alive: true,
        has_acted: false,
        vote_target: null,
        action_target: null
      });
      await storage.updateGame(game.id, { host_id: player.id });
      await storage.createGameEvent({
        game_id: game.id,
        event_type: "game_created",
        description: `Game created by ${hostName}`,
        data: { hostName, roomCode }
      });
      res.json({ roomCode, playerId: player.id, gameId: game.id });
    } catch (error) {
      console.error("Error creating game:", error);
      res.status(400).json({ message: error instanceof Error ? error.message : "Invalid request" });
    }
  });
  app2.post("/api/games/:roomCode/join", async (req, res) => {
    try {
      const { roomCode } = req.params;
      const { playerName } = z.object({
        playerName: z.string().min(1).max(50)
      }).parse(req.body);
      const game = await storage.getGameByRoomCode(roomCode);
      if (!game) {
        return res.status(404).json({ message: "Game not found" });
      }
      if (game.status !== GAME_STATUS.WAITING) {
        return res.status(400).json({ message: "Game is not accepting new players" });
      }
      const existingPlayers = await storage.getPlayersByGameId(game.id);
      if (existingPlayers.length >= 12) {
        return res.status(400).json({ message: "Game is full" });
      }
      if (existingPlayers.some((p) => p.name === playerName)) {
        return res.status(400).json({ message: "Name already taken" });
      }
      const player = await storage.createPlayer({
        game_id: game.id,
        name: playerName,
        role: null,
        is_host: false,
        is_alive: true,
        has_acted: false,
        vote_target: null,
        action_target: null
      });
      await storage.createGameEvent({
        game_id: game.id,
        event_type: "player_joined",
        description: `${playerName} joined the game`,
        data: { playerName }
      });
      res.json({ playerId: player.id, gameId: game.id });
    } catch (error) {
      console.error("Error joining game:", error);
      res.status(400).json({ message: error instanceof Error ? error.message : "Invalid request" });
    }
  });
  app2.get("/api/games/:roomCode", async (req, res) => {
    try {
      const { roomCode } = req.params;
      const game = await storage.getGameByRoomCode(roomCode);
      if (!game) {
        return res.status(404).json({ message: "Game not found" });
      }
      const players2 = await storage.getPlayersByGameId(game.id);
      const events = await storage.getGameEventsByGameId(game.id);
      res.json({
        game,
        players: players2,
        events: events.slice(-20)
        // Last 20 events
      });
    } catch (error) {
      console.error("Error fetching game:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });
  app2.post("/api/games/:roomCode/start", async (req, res) => {
    try {
      const { roomCode } = req.params;
      const { playerId } = z.object({
        playerId: z.string()
      }).parse(req.body);
      const game = await storage.getGameByRoomCode(roomCode);
      if (!game) {
        return res.status(404).json({ message: "Game not found" });
      }
      const players2 = await storage.getPlayersByGameId(game.id);
      const host = players2.find((p) => p.id === playerId && p.is_host);
      if (!host) {
        return res.status(403).json({ message: "Only the host can start the game" });
      }
      if (players2.length < 4) {
        return res.status(400).json({ message: "Need at least 4 players to start" });
      }
      if (game.status !== GAME_STATUS.WAITING) {
        return res.status(400).json({ message: "Game has already started" });
      }
      const roles = assignRoles(players2.length);
      for (let i = 0; i < players2.length; i++) {
        await storage.updatePlayer(players2[i].id, { role: roles[i] });
      }
      const phaseEndTime = /* @__PURE__ */ new Date();
      phaseEndTime.setMinutes(phaseEndTime.getMinutes() + 3);
      await storage.updateGame(game.id, {
        status: GAME_STATUS.IN_PROGRESS,
        current_phase: PHASES.NIGHT,
        phase_end_time: phaseEndTime
      });
      await storage.createGameEvent({
        game_id: game.id,
        event_type: "game_started",
        description: "Game has started! Night phase begins.",
        data: { playerCount: players2.length }
      });
      res.json({ message: "Game started successfully" });
    } catch (error) {
      console.error("Error starting game:", error);
      res.status(400).json({ message: error instanceof Error ? error.message : "Invalid request" });
    }
  });
  app2.post("/api/games/:roomCode/action", async (req, res) => {
    try {
      const { roomCode } = req.params;
      const { playerId, actionType, targetId } = z.object({
        playerId: z.string(),
        actionType: z.enum(["kill", "heal", "investigate", "vote"]),
        targetId: z.string().optional()
      }).parse(req.body);
      const game = await storage.getGameByRoomCode(roomCode);
      if (!game) {
        return res.status(404).json({ message: "Game not found" });
      }
      if (game.status !== GAME_STATUS.IN_PROGRESS) {
        return res.status(400).json({ message: "Game is not in progress" });
      }
      const player = await storage.getPlayer(playerId);
      if (!player || player.game_id !== game.id) {
        return res.status(404).json({ message: "Player not found" });
      }
      if (!player.is_alive) {
        return res.status(400).json({ message: "Dead players cannot act" });
      }
      if (game.current_phase === PHASES.NIGHT) {
        if (actionType === "kill" && player.role !== ROLES.MAFIA) {
          return res.status(400).json({ message: "Only mafia can kill" });
        }
        if (actionType === "heal" && player.role !== ROLES.DOCTOR) {
          return res.status(400).json({ message: "Only doctor can heal" });
        }
        if (actionType === "investigate" && player.role !== ROLES.DETECTIVE) {
          return res.status(400).json({ message: "Only detective can investigate" });
        }
      } else if (game.current_phase === PHASES.VOTING) {
        if (actionType !== "vote") {
          return res.status(400).json({ message: "Only voting is allowed during voting phase" });
        }
      } else {
        return res.status(400).json({ message: "Invalid phase for actions" });
      }
      await storage.createGameAction({
        game_id: game.id,
        player_id: playerId,
        action_type: actionType,
        target_id: targetId || null,
        phase: game.current_phase,
        day: game.current_day || 1
      });
      if (actionType === "vote") {
        await storage.updatePlayer(playerId, { vote_target: targetId || null });
      } else {
        await storage.updatePlayer(playerId, {
          has_acted: true,
          action_target: targetId || null
        });
      }
      res.json({ message: "Action submitted successfully" });
    } catch (error) {
      console.error("Error submitting action:", error);
      res.status(400).json({ message: error instanceof Error ? error.message : "Invalid request" });
    }
  });
  app2.post("/api/games/:roomCode/advance-phase", async (req, res) => {
    try {
      const { roomCode } = req.params;
      const game = await storage.getGameByRoomCode(roomCode);
      if (!game) {
        return res.status(404).json({ message: "Game not found" });
      }
      if (game.status !== GAME_STATUS.IN_PROGRESS) {
        return res.status(400).json({ message: "Game is not in progress" });
      }
      const players2 = await storage.getPlayersByGameId(game.id);
      const alivePlayers = players2.filter((p) => p.is_alive);
      const actions = await storage.getGameActionsByGameId(game.id);
      let newPhase = game.current_phase;
      let newDay = game.current_day;
      let phaseEndTime = /* @__PURE__ */ new Date();
      if (game.current_phase === PHASES.NIGHT) {
        const currentNightActions = actions.filter(
          (a) => a.phase === PHASES.NIGHT && a.day === game.current_day
        );
        const killActions = currentNightActions.filter((a) => a.action_type === "kill");
        const healActions = currentNightActions.filter((a) => a.action_type === "heal");
        const investigateActions = currentNightActions.filter((a) => a.action_type === "investigate");
        const killTargets = killActions.map((a) => a.target_id).filter(Boolean);
        const healTargets = healActions.map((a) => a.target_id).filter(Boolean);
        for (const targetId of killTargets) {
          if (!healTargets.includes(targetId)) {
            if (targetId) {
              await storage.updatePlayer(targetId, { is_alive: false });
            }
            if (targetId) {
              const target = await storage.getPlayer(targetId);
              if (target) {
                await storage.createGameEvent({
                  game_id: game.id,
                  event_type: "player_eliminated",
                  description: `${target.name} was eliminated during the night`,
                  data: { playerId: targetId, playerName: target.name, cause: "mafia_kill" }
                });
              }
            }
          }
        }
        for (const player of players2) {
          await storage.updatePlayer(player.id, { has_acted: false, action_target: null });
        }
        newPhase = PHASES.DAY;
        phaseEndTime.setMinutes(phaseEndTime.getMinutes() + 5);
      } else if (game.current_phase === PHASES.DAY) {
        newPhase = PHASES.VOTING;
        phaseEndTime.setMinutes(phaseEndTime.getMinutes() + 3);
      } else if (game.current_phase === PHASES.VOTING) {
        const currentVotes = actions.filter(
          (a) => a.action_type === "vote" && a.day === game.current_day
        );
        const voteCount = {};
        for (const vote of currentVotes) {
          if (vote.target_id) {
            voteCount[vote.target_id] = (voteCount[vote.target_id] || 0) + 1;
          }
        }
        let maxVotes = 0;
        let eliminatedPlayerId = null;
        for (const [playerId, votes] of Object.entries(voteCount)) {
          if (votes > maxVotes) {
            maxVotes = votes;
            eliminatedPlayerId = playerId;
          }
        }
        if (eliminatedPlayerId && maxVotes > alivePlayers.length / 2) {
          await storage.updatePlayer(eliminatedPlayerId, { is_alive: false });
          const eliminatedPlayer = await storage.getPlayer(eliminatedPlayerId);
          if (eliminatedPlayer) {
            await storage.createGameEvent({
              game_id: game.id,
              event_type: "player_eliminated",
              description: `${eliminatedPlayer.name} was eliminated by vote`,
              data: { playerId: eliminatedPlayerId, playerName: eliminatedPlayer.name, cause: "vote", votes: maxVotes }
            });
          }
        }
        for (const player of players2) {
          await storage.updatePlayer(player.id, { vote_target: null });
        }
        newPhase = PHASES.NIGHT;
        newDay = (game.current_day || 1) + 1;
        phaseEndTime.setMinutes(phaseEndTime.getMinutes() + 3);
      }
      const updatedPlayers = await storage.getPlayersByGameId(game.id);
      const winner = checkWinCondition(updatedPlayers);
      if (winner) {
        newPhase = PHASES.ENDED;
        await storage.updateGame(game.id, {
          current_phase: newPhase,
          winner,
          status: GAME_STATUS.ENDED,
          phase_end_time: null
        });
        await storage.createGameEvent({
          game_id: game.id,
          event_type: "game_end",
          description: `Game ended! ${winner === "mafia" ? "Mafia" : "Town"} wins!`,
          data: { winner }
        });
      } else {
        await storage.updateGame(game.id, {
          current_phase: newPhase,
          current_day: newDay,
          phase_end_time: phaseEndTime
        });
        await storage.createGameEvent({
          game_id: game.id,
          event_type: "phase_change",
          description: `${newPhase ? newPhase.charAt(0).toUpperCase() + newPhase.slice(1) : "Unknown"} phase begins`,
          data: { phase: newPhase, day: newDay }
        });
      }
      res.json({ message: "Phase advanced successfully" });
    } catch (error) {
      console.error("Error advancing phase:", error);
      res.status(500).json({ message: "Internal server error" });
    }
  });
  const httpServer = createServer(app2);
  return httpServer;
}

// server/vite.ts
import express from "express";
import fs from "fs";
import path2 from "path";
import { createServer as createViteServer, createLogger } from "vite";

// vite.config.ts
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";
import runtimeErrorOverlay from "@replit/vite-plugin-runtime-error-modal";
var vite_config_default = defineConfig({
  plugins: [
    react(),
    runtimeErrorOverlay(),
    ...process.env.NODE_ENV !== "production" && process.env.REPL_ID !== void 0 ? [
      await import("@replit/vite-plugin-cartographer").then(
        (m) => m.cartographer()
      )
    ] : []
  ],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "client", "src"),
      "@shared": path.resolve(import.meta.dirname, "shared"),
      "@assets": path.resolve(import.meta.dirname, "attached_assets")
    }
  },
  root: path.resolve(import.meta.dirname, "client"),
  build: {
    outDir: path.resolve(import.meta.dirname, "dist/public"),
    emptyOutDir: true
  },
  server: {
    fs: {
      strict: true,
      deny: ["**/.*"]
    }
  }
});

// server/vite.ts
import { nanoid } from "nanoid";
var viteLogger = createLogger();
function log(message, source = "express") {
  const formattedTime = (/* @__PURE__ */ new Date()).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: true
  });
  console.log(`${formattedTime} [${source}] ${message}`);
}
async function setupVite(app2, server) {
  const serverOptions = {
    middlewareMode: true,
    hmr: { server },
    allowedHosts: true
  };
  const vite = await createViteServer({
    ...vite_config_default,
    configFile: false,
    customLogger: {
      ...viteLogger,
      error: (msg, options) => {
        viteLogger.error(msg, options);
        process.exit(1);
      }
    },
    server: serverOptions,
    appType: "custom"
  });
  app2.use(vite.middlewares);
  app2.use("*", async (req, res, next) => {
    const url = req.originalUrl;
    try {
      const clientTemplate = path2.resolve(
        import.meta.dirname,
        "..",
        "client",
        "index.html"
      );
      let template = await fs.promises.readFile(clientTemplate, "utf-8");
      template = template.replace(
        `src="/src/main.tsx"`,
        `src="/src/main.tsx?v=${nanoid()}"`
      );
      const page = await vite.transformIndexHtml(url, template);
      res.status(200).set({ "Content-Type": "text/html" }).end(page);
    } catch (e) {
      vite.ssrFixStacktrace(e);
      next(e);
    }
  });
}
function serveStatic(app2) {
  const distPath = path2.resolve(import.meta.dirname, "public");
  if (!fs.existsSync(distPath)) {
    throw new Error(
      `Could not find the build directory: ${distPath}, make sure to build the client first`
    );
  }
  app2.use(express.static(distPath));
  app2.use("*", (_req, res) => {
    res.sendFile(path2.resolve(distPath, "index.html"));
  });
}

// server/index.ts
var app = express2();
app.use(express2.json());
app.use(express2.urlencoded({ extended: false }));
app.use((req, res, next) => {
  const start = Date.now();
  const path3 = req.path;
  let capturedJsonResponse = void 0;
  const originalResJson = res.json;
  res.json = function(bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };
  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path3.startsWith("/api")) {
      let logLine = `${req.method} ${path3} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }
      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "\u2026";
      }
      log(logLine);
    }
  });
  next();
});
(async () => {
  const server = await registerRoutes(app);
  app.use((err, _req, res, _next) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";
    res.status(status).json({ message });
    throw err;
  });
  if (app.get("env") === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }
  const port = parseInt(process.env.PORT || "5000", 10);
  server.listen({
    port,
    host: "0.0.0.0",
    reusePort: true
  }, () => {
    log(`serving on port ${port}`);
  });
})();
