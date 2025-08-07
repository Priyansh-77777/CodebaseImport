import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertGameSchema, insertPlayerSchema, insertGameActionSchema, insertGameEventSchema, ROLES, PHASES, GAME_STATUS } from "@shared/schema";
import { z } from "zod";

// Generate random room code
function generateRoomCode(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = '';
  for (let i = 0; i < 6; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

// Assign roles to players
function assignRoles(playerCount: number): string[] {
  const roles = [];
  
  // Determine role distribution based on player count
  const mafiaCount = Math.floor(playerCount / 4) + 1; // 1 mafia for every 4 players, minimum 1
  const doctorCount = playerCount >= 5 ? 1 : 0;
  const detectiveCount = playerCount >= 6 ? 1 : 0;
  const civilianCount = playerCount - mafiaCount - doctorCount - detectiveCount;

  // Add roles to array
  for (let i = 0; i < mafiaCount; i++) roles.push(ROLES.MAFIA);
  for (let i = 0; i < doctorCount; i++) roles.push(ROLES.DOCTOR);
  for (let i = 0; i < detectiveCount; i++) roles.push(ROLES.DETECTIVE);
  for (let i = 0; i < civilianCount; i++) roles.push(ROLES.CIVILIAN);

  // Shuffle roles
  for (let i = roles.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [roles[i], roles[j]] = [roles[j], roles[i]];
  }

  return roles;
}

// Check win conditions
function checkWinCondition(players: any[]): string | null {
  const alivePlayers = players.filter(p => p.is_alive);
  const mafiaCount = alivePlayers.filter(p => p.role === ROLES.MAFIA).length;
  const townCount = alivePlayers.length - mafiaCount;

  if (mafiaCount === 0) return 'town';
  if (mafiaCount >= townCount) return 'mafia';
  return null;
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Create a new game
  app.post("/api/games", async (req, res) => {
    try {
      const { hostName } = z.object({
        hostName: z.string().min(1).max(50),
      }).parse(req.body);

      let roomCode: string;
      let existingGame;
      
      // Generate unique room code
      do {
        roomCode = generateRoomCode();
        existingGame = await storage.getGameByRoomCode(roomCode);
      } while (existingGame);

      // Create game
      const game = await storage.createGame({
        room_code: roomCode,
        host_id: "", // Will be set when host joins
        status: GAME_STATUS.WAITING,
        current_phase: PHASES.DAY,
        current_day: 1,
        phase_end_time: null,
        winner: null,
        settings: {},
      });

      // Create host player
      const player = await storage.createPlayer({
        game_id: game.id,
        name: hostName,
        role: null,
        is_host: true,
        is_alive: true,
        has_acted: false,
        vote_target: null,
        action_target: null,
      });

      // Update game with host_id
      await storage.updateGame(game.id, { host_id: player.id });

      // Create game event
      await storage.createGameEvent({
        game_id: game.id,
        event_type: "game_created",
        description: `Game created by ${hostName}`,
        data: { hostName, roomCode },
      });

      res.json({ roomCode, playerId: player.id, gameId: game.id });
    } catch (error) {
      console.error('Error creating game:', error);
      res.status(400).json({ message: error instanceof Error ? error.message : "Invalid request" });
    }
  });

  // Join a game
  app.post("/api/games/:roomCode/join", async (req, res) => {
    try {
      const { roomCode } = req.params;
      const { playerName } = z.object({
        playerName: z.string().min(1).max(50),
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

      // Check if name is already taken
      if (existingPlayers.some(p => p.name === playerName)) {
        return res.status(400).json({ message: "Name already taken" });
      }

      // Create player
      const player = await storage.createPlayer({
        game_id: game.id,
        name: playerName,
        role: null,
        is_host: false,
        is_alive: true,
        has_acted: false,
        vote_target: null,
        action_target: null,
      });

      // Create game event
      await storage.createGameEvent({
        game_id: game.id,
        event_type: "player_joined",
        description: `${playerName} joined the game`,
        data: { playerName },
      });

      res.json({ playerId: player.id, gameId: game.id });
    } catch (error) {
      console.error('Error joining game:', error);
      res.status(400).json({ message: error instanceof Error ? error.message : "Invalid request" });
    }
  });

  // Get game state
  app.get("/api/games/:roomCode", async (req, res) => {
    try {
      const { roomCode } = req.params;
      
      const game = await storage.getGameByRoomCode(roomCode);
      if (!game) {
        return res.status(404).json({ message: "Game not found" });
      }

      const players = await storage.getPlayersByGameId(game.id);
      const events = await storage.getGameEventsByGameId(game.id);

      res.json({
        game,
        players,
        events: events.slice(-20), // Last 20 events
      });
    } catch (error) {
      console.error('Error fetching game:', error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Start game
  app.post("/api/games/:roomCode/start", async (req, res) => {
    try {
      const { roomCode } = req.params;
      const { playerId } = z.object({
        playerId: z.string(),
      }).parse(req.body);

      const game = await storage.getGameByRoomCode(roomCode);
      if (!game) {
        return res.status(404).json({ message: "Game not found" });
      }

      const players = await storage.getPlayersByGameId(game.id);
      const host = players.find(p => p.id === playerId && p.is_host);
      
      if (!host) {
        return res.status(403).json({ message: "Only the host can start the game" });
      }

      if (players.length < 4) {
        return res.status(400).json({ message: "Need at least 4 players to start" });
      }

      if (game.status !== GAME_STATUS.WAITING) {
        return res.status(400).json({ message: "Game has already started" });
      }

      // Assign roles
      const roles = assignRoles(players.length);
      
      for (let i = 0; i < players.length; i++) {
        await storage.updatePlayer(players[i].id, { role: roles[i] });
      }

      // Start with night phase
      const phaseEndTime = new Date();
      phaseEndTime.setMinutes(phaseEndTime.getMinutes() + 3); // 3 minutes for night phase

      await storage.updateGame(game.id, {
        status: GAME_STATUS.IN_PROGRESS,
        current_phase: PHASES.NIGHT,
        phase_end_time: phaseEndTime,
      });

      // Create game event
      await storage.createGameEvent({
        game_id: game.id,
        event_type: "game_started",
        description: "Game has started! Night phase begins.",
        data: { playerCount: players.length },
      });

      res.json({ message: "Game started successfully" });
    } catch (error) {
      console.error('Error starting game:', error);
      res.status(400).json({ message: error instanceof Error ? error.message : "Invalid request" });
    }
  });

  // Submit action (vote, kill, heal, investigate)
  app.post("/api/games/:roomCode/action", async (req, res) => {
    try {
      const { roomCode } = req.params;
      const { playerId, actionType, targetId } = z.object({
        playerId: z.string(),
        actionType: z.enum(["kill", "heal", "investigate", "vote"]),
        targetId: z.string().optional(),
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

      // Validate action based on phase and role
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

      // Record action
      await storage.createGameAction({
        game_id: game.id,
        player_id: playerId,
        action_type: actionType,
        target_id: targetId || null,
        phase: game.current_phase,
        day: game.current_day || 1,
      });

      // Update player action status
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
      console.error('Error submitting action:', error);
      res.status(400).json({ message: error instanceof Error ? error.message : "Invalid request" });
    }
  });

  // Process phase transition
  app.post("/api/games/:roomCode/advance-phase", async (req, res) => {
    try {
      const { roomCode } = req.params;

      const game = await storage.getGameByRoomCode(roomCode);
      if (!game) {
        return res.status(404).json({ message: "Game not found" });
      }

      if (game.status !== GAME_STATUS.IN_PROGRESS) {
        return res.status(400).json({ message: "Game is not in progress" });
      }

      const players = await storage.getPlayersByGameId(game.id);
      const alivePlayers = players.filter(p => p.is_alive);
      const actions = await storage.getGameActionsByGameId(game.id);
      
      let newPhase = game.current_phase;
      let newDay = game.current_day;
      let phaseEndTime = new Date();

      if (game.current_phase === PHASES.NIGHT) {
        // Process night actions
        const currentNightActions = actions.filter(a => 
          a.phase === PHASES.NIGHT && a.day === game.current_day
        );

        const killActions = currentNightActions.filter(a => a.action_type === "kill");
        const healActions = currentNightActions.filter(a => a.action_type === "heal");
        const investigateActions = currentNightActions.filter(a => a.action_type === "investigate");

        // Process kills and heals
        const killTargets = killActions.map(a => a.target_id).filter(Boolean);
        const healTargets = healActions.map(a => a.target_id).filter(Boolean);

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
                data: { playerId: targetId, playerName: target.name, cause: "mafia_kill" },
              });
              }
            }
          }
        }

        // Reset player actions for next phase
        for (const player of players) {
          await storage.updatePlayer(player.id, { has_acted: false, action_target: null });
        }

        newPhase = PHASES.DAY;
        phaseEndTime.setMinutes(phaseEndTime.getMinutes() + 5); // 5 minutes for day discussion
      } else if (game.current_phase === PHASES.DAY) {
        newPhase = PHASES.VOTING;
        phaseEndTime.setMinutes(phaseEndTime.getMinutes() + 3); // 3 minutes for voting
      } else if (game.current_phase === PHASES.VOTING) {
        // Process votes
        const currentVotes = actions.filter(a => 
          a.action_type === "vote" && a.day === game.current_day
        );

        const voteCount: Record<string, number> = {};
        for (const vote of currentVotes) {
          if (vote.target_id) {
            voteCount[vote.target_id] = (voteCount[vote.target_id] || 0) + 1;
          }
        }

        // Find player with most votes
        let maxVotes = 0;
        let eliminatedPlayerId = null;
        for (const [playerId, votes] of Object.entries(voteCount)) {
          if (votes > maxVotes) {
            maxVotes = votes;
            eliminatedPlayerId = playerId;
          }
        }

        // Eliminate player if they have majority
        if (eliminatedPlayerId && maxVotes > alivePlayers.length / 2) {
          await storage.updatePlayer(eliminatedPlayerId, { is_alive: false });
          const eliminatedPlayer = await storage.getPlayer(eliminatedPlayerId);
          if (eliminatedPlayer) {
            await storage.createGameEvent({
              game_id: game.id,
              event_type: "player_eliminated",
              description: `${eliminatedPlayer.name} was eliminated by vote`,
              data: { playerId: eliminatedPlayerId, playerName: eliminatedPlayer.name, cause: "vote", votes: maxVotes },
            });
          }
        }

        // Reset votes
        for (const player of players) {
          await storage.updatePlayer(player.id, { vote_target: null });
        }

        newPhase = PHASES.NIGHT;
        newDay = (game.current_day || 1) + 1;
        phaseEndTime.setMinutes(phaseEndTime.getMinutes() + 3); // 3 minutes for night
      }

      // Check win conditions
      const updatedPlayers = await storage.getPlayersByGameId(game.id);
      const winner = checkWinCondition(updatedPlayers);
      
      if (winner) {
        newPhase = PHASES.ENDED;
        await storage.updateGame(game.id, {
          current_phase: newPhase,
          winner,
          status: GAME_STATUS.ENDED,
          phase_end_time: null,
        });

        await storage.createGameEvent({
          game_id: game.id,
          event_type: "game_end",
          description: `Game ended! ${winner === 'mafia' ? 'Mafia' : 'Town'} wins!`,
          data: { winner },
        });
      } else {
        await storage.updateGame(game.id, {
          current_phase: newPhase,
          current_day: newDay,
          phase_end_time: phaseEndTime,
        });

        await storage.createGameEvent({
          game_id: game.id,
          event_type: "phase_change",
          description: `${newPhase ? newPhase.charAt(0).toUpperCase() + newPhase.slice(1) : 'Unknown'} phase begins`,
          data: { phase: newPhase, day: newDay },
        });
      }

      res.json({ message: "Phase advanced successfully" });
    } catch (error) {
      console.error('Error advancing phase:', error);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
