export type Role = "mafia" | "doctor" | "detective" | "civilian";
export type Phase = "day" | "night" | "voting" | "ended";
export type GameStatus = "waiting" | "in_progress" | "ended";

export interface Player {
  id: string;
  game_id: string;
  name: string;
  role: Role | null;
  is_alive: boolean;
  is_host: boolean;
  has_acted: boolean;
  vote_target: string | null;
  action_target: string | null;
  joined_at: Date;
}

export interface Game {
  id: string;
  room_code: string;
  host_id: string;
  status: GameStatus;
  current_phase: Phase;
  current_day: number;
  phase_end_time: Date | null;
  winner: string | null;
  settings: any;
  created_at: Date;
  updated_at: Date;
}

export interface GameEvent {
  id: string;
  game_id: string;
  event_type: string;
  description: string;
  data: any;
  created_at: Date;
}

export const ROLE_DESCRIPTIONS: Record<Role, string> = {
  mafia: "Eliminate townspeople at night. Win when you equal or outnumber the town.",
  doctor: "Save one person each night (including yourself). Help the town win.",
  detective: "Investigate one person each night to learn their role. Help the town win.",
  civilian: "Vote during the day to eliminate the mafia. Help the town win.",
};

export const ROLE_EMOJIS: Record<Role, string> = {
  mafia: "🔪",
  doctor: "🏥",
  detective: "🔍",
  civilian: "👥",
};

export const PHASE_EMOJIS: Record<Phase, string> = {
  day: "☀️",
  night: "🌙",
  voting: "🗳️",
  ended: "🏆",
};
