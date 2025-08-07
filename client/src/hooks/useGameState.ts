import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Game, Player, GameEvent } from "@/types/game";

interface GameStateResponse {
  game: Game;
  players: Player[];
  events: GameEvent[];
}

export function useGameState(roomCode?: string) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch game state
  const {
    data: gameData,
    isLoading,
    error,
    refetch: fetchGameData,
  } = useQuery<GameStateResponse>({
    queryKey: ["/api/games", roomCode],
    enabled: !!roomCode,
    refetchInterval: 2000, // Poll every 2 seconds for real-time updates
    retry: 1,
  });

  // Create game mutation
  const createGameMutation = useMutation({
    mutationFn: async (hostName: string) => {
      const response = await apiRequest("POST", "/api/games", { hostName });
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Game created!",
        description: "Your game room has been created successfully.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Failed to create game",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
    },
  });

  // Join game mutation
  const joinGameMutation = useMutation({
    mutationFn: async ({ roomCode, playerName }: { roomCode: string; playerName: string }) => {
      const response = await apiRequest("POST", `/api/games/${roomCode}/join`, { playerName });
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Joined game!",
        description: "You have successfully joined the game.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Failed to join game",
        description: error.message || "Please check the room code and try again.",
        variant: "destructive",
      });
    },
  });

  // Start game mutation
  const startGameMutation = useMutation({
    mutationFn: async ({ roomCode, playerId }: { roomCode: string; playerId: string }) => {
      const response = await apiRequest("POST", `/api/games/${roomCode}/start`, { playerId });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/games", roomCode] });
      toast({
        title: "Game started!",
        description: "The game has begun. Good luck!",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Failed to start game",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
    },
  });

  // Submit action mutation
  const submitActionMutation = useMutation({
    mutationFn: async ({ 
      roomCode, 
      playerId, 
      actionType, 
      targetId 
    }: { 
      roomCode: string; 
      playerId: string; 
      actionType: string; 
      targetId?: string; 
    }) => {
      const response = await apiRequest("POST", `/api/games/${roomCode}/action`, {
        playerId,
        actionType,
        targetId,
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/games", roomCode] });
      toast({
        title: "Action submitted",
        description: "Your action has been recorded.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Action failed",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
    },
  });

  // Advance phase mutation
  const advancePhaseMutation = useMutation({
    mutationFn: async (roomCode: string) => {
      const response = await apiRequest("POST", `/api/games/${roomCode}/advance-phase`);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/games", roomCode] });
    },
    onError: (error: any) => {
      console.error("Failed to advance phase:", error);
    },
  });

  // Helper functions
  const createGame = async (hostName: string) => {
    return createGameMutation.mutateAsync(hostName);
  };

  const joinGame = async (roomCode: string, playerName: string) => {
    const result = await joinGameMutation.mutateAsync({ roomCode, playerName });
    return result.playerId;
  };

  const startGame = async (roomCode: string, playerId: string) => {
    return startGameMutation.mutateAsync({ roomCode, playerId });
  };

  const submitAction = async (roomCode: string, playerId: string, actionType: string, targetId?: string) => {
    return submitActionMutation.mutateAsync({ roomCode, playerId, actionType, targetId });
  };

  const advancePhase = async (roomCode: string) => {
    return advancePhaseMutation.mutateAsync(roomCode);
  };

  const getCurrentPlayer = (playerId: string) => {
    return gameData?.players.find(p => p.id === playerId);
  };

  return {
    // Data
    game: gameData?.game,
    players: gameData?.players || [],
    events: gameData?.events || [],
    currentPlayer: null, // Will be set by components that know the player ID
    
    // Loading states
    isLoading,
    isCreatingGame: createGameMutation.isPending,
    isJoiningGame: joinGameMutation.isPending,
    isStartingGame: startGameMutation.isPending,
    isSubmittingAction: submitActionMutation.isPending,
    
    // Functions
    createGame,
    joinGame,
    startGame,
    submitAction,
    advancePhase,
    fetchGameData: () => fetchGameData(),
    getCurrentPlayer,
    
    // Error
    error,
  };
}
