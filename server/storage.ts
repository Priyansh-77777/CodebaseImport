import { type User, type InsertUser, type Game, type InsertGame, type Player, type InsertPlayer, type GameAction, type InsertGameAction, type GameEvent, type InsertGameEvent, ROLES, PHASES, GAME_STATUS } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  // User methods
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;

  // Game methods
  createGame(game: InsertGame): Promise<Game>;
  getGame(id: string): Promise<Game | undefined>;
  getGameByRoomCode(roomCode: string): Promise<Game | undefined>;
  updateGame(id: string, updates: Partial<Game>): Promise<Game | undefined>;
  deleteGame(id: string): Promise<boolean>;

  // Player methods
  createPlayer(player: InsertPlayer): Promise<Player>;
  getPlayer(id: string): Promise<Player | undefined>;
  getPlayersByGameId(gameId: string): Promise<Player[]>;
  updatePlayer(id: string, updates: Partial<Player>): Promise<Player | undefined>;
  deletePlayer(id: string): Promise<boolean>;

  // Game action methods
  createGameAction(action: InsertGameAction): Promise<GameAction>;
  getGameActionsByGameId(gameId: string): Promise<GameAction[]>;

  // Game event methods
  createGameEvent(event: InsertGameEvent): Promise<GameEvent>;
  getGameEventsByGameId(gameId: string): Promise<GameEvent[]>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private games: Map<string, Game>;
  private players: Map<string, Player>;
  private gameActions: Map<string, GameAction>;
  private gameEvents: Map<string, GameEvent>;

  constructor() {
    this.users = new Map();
    this.games = new Map();
    this.players = new Map();
    this.gameActions = new Map();
    this.gameEvents = new Map();
  }

  // User methods
  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  // Game methods
  async createGame(insertGame: InsertGame): Promise<Game> {
    const id = randomUUID();
    const now = new Date();
    const game: Game = {
      ...insertGame,
      id,
      created_at: now,
      updated_at: now,
      status: GAME_STATUS.WAITING,
      current_phase: PHASES.DAY,
      current_day: 1,
      phase_end_time: null,
      winner: null,
      settings: insertGame.settings || {},
    };
    this.games.set(id, game);
    return game;
  }

  async getGame(id: string): Promise<Game | undefined> {
    return this.games.get(id);
  }

  async getGameByRoomCode(roomCode: string): Promise<Game | undefined> {
    return Array.from(this.games.values()).find(
      (game) => game.room_code === roomCode,
    );
  }

  async updateGame(id: string, updates: Partial<Game>): Promise<Game | undefined> {
    const game = this.games.get(id);
    if (!game) return undefined;

    const updatedGame: Game = {
      ...game,
      ...updates,
      updated_at: new Date(),
    };
    this.games.set(id, updatedGame);
    return updatedGame;
  }

  async deleteGame(id: string): Promise<boolean> {
    return this.games.delete(id);
  }

  // Player methods
  async createPlayer(insertPlayer: InsertPlayer): Promise<Player> {
    const id = randomUUID();
    const now = new Date();
    const player: Player = {
      ...insertPlayer,
      id,
      joined_at: now,
      is_alive: true,
      has_acted: false,
      vote_target: null,
      action_target: null,
      role: insertPlayer.role || null,
      is_host: insertPlayer.is_host || false,
    };
    this.players.set(id, player);
    return player;
  }

  async getPlayer(id: string): Promise<Player | undefined> {
    return this.players.get(id);
  }

  async getPlayersByGameId(gameId: string): Promise<Player[]> {
    return Array.from(this.players.values()).filter(
      (player) => player.game_id === gameId,
    );
  }

  async updatePlayer(id: string, updates: Partial<Player>): Promise<Player | undefined> {
    const player = this.players.get(id);
    if (!player) return undefined;

    const updatedPlayer: Player = {
      ...player,
      ...updates,
    };
    this.players.set(id, updatedPlayer);
    return updatedPlayer;
  }

  async deletePlayer(id: string): Promise<boolean> {
    return this.players.delete(id);
  }

  // Game action methods
  async createGameAction(insertAction: InsertGameAction): Promise<GameAction> {
    const id = randomUUID();
    const now = new Date();
    const action: GameAction = {
      ...insertAction,
      id,
      created_at: now,
      target_id: insertAction.target_id || null,
    };
    this.gameActions.set(id, action);
    return action;
  }

  async getGameActionsByGameId(gameId: string): Promise<GameAction[]> {
    return Array.from(this.gameActions.values()).filter(
      (action) => action.game_id === gameId,
    );
  }

  // Game event methods
  async createGameEvent(insertEvent: InsertGameEvent): Promise<GameEvent> {
    const id = randomUUID();
    const now = new Date();
    const event: GameEvent = {
      ...insertEvent,
      id,
      created_at: now,
      data: insertEvent.data || null,
    };
    this.gameEvents.set(id, event);
    return event;
  }

  async getGameEventsByGameId(gameId: string): Promise<GameEvent[]> {
    return Array.from(this.gameEvents.values()).filter(
      (event) => event.game_id === gameId,
    );
  }
}

export const storage = new MemStorage();
