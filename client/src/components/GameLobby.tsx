import { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { useGameState } from '@/hooks/useGameState';
import { Player } from '@/types/game';
import { Crown, Users, Hash, Copy, Play, UserPlus, Settings } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface GameLobbyProps {
  roomCode: string;
}

export function GameLobby({ roomCode }: GameLobbyProps) {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const playerId = localStorage.getItem('playerId') || '';
  
  const { game, players, startGame, isStartingGame, fetchGameData } = useGameState(roomCode);
  
  const currentPlayer = players.find(p => p.id === playerId);
  const isHost = currentPlayer?.is_host || false;

  useEffect(() => {
    if (game?.status === 'in_progress') {
      setLocation(`/game/${roomCode}`);
    }
  }, [game?.status, roomCode, setLocation]);

  const handleStartGame = async () => {
    if (!isHost) return;
    
    try {
      await startGame(roomCode, playerId);
    } catch (error) {
      console.error('Error starting game:', error);
    }
  };

  const handleCopyRoomCode = async () => {
    try {
      await navigator.clipboard.writeText(roomCode);
      toast({
        title: "Room code copied!",
        description: "Share this code with your friends.",
      });
    } catch (error) {
      toast({
        title: "Failed to copy",
        description: "Please copy the room code manually.",
        variant: "destructive",
      });
    }
  };

  if (!game) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading game...</p>
        </div>
      </div>
    );
  }

  const emptySlots = Math.max(0, 12 - players.length);

  return (
    <div className="min-h-screen p-4" 
         style={{ background: 'linear-gradient(135deg, hsl(222, 84%, 5%) 0%, hsl(220, 13%, 18%) 50%, hsl(215, 25%, 27%) 100%)' }}>
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Lobby Header */}
        <Card className="bg-gradient-to-br from-gray-800/50 to-gray-900/50 backdrop-blur-lg border-gray-700/50 shadow-2xl">
          <CardHeader className="text-center space-y-4">
            <h1 className="text-3xl font-bold text-primary">Game Lobby</h1>
            <div className="flex items-center justify-center space-x-4 text-gray-300">
              <div className="flex items-center space-x-2">
                <Hash className="h-4 w-4" />
                <span className="font-mono text-lg" data-testid="text-room-code">{roomCode}</span>
              </div>
              <div className="w-1 h-1 bg-gray-600 rounded-full"></div>
              <div className="flex items-center space-x-2">
                <Users className="h-4 w-4" />
                <span data-testid="text-player-count">{players.length}</span>
                <span>Players</span>
              </div>
            </div>
            <div className="inline-flex items-center space-x-2 bg-green-500/20 border border-green-500/30 rounded-lg px-3 py-1 text-green-400">
              <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
              <span className="text-sm">Waiting for players...</span>
            </div>
          </CardHeader>
        </Card>

        {/* Player List */}
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <Card className="bg-gradient-to-br from-gray-800/50 to-gray-900/50 backdrop-blur-lg border-gray-700/50 shadow-2xl">
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Users className="h-5 w-5 text-primary" />
                  <span>Players</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                {/* Active Players */}
                <div className="grid gap-3 sm:grid-cols-2 mb-4">
                  {players.map((player: Player, index: number) => (
                    <div
                      key={player.id}
                      data-testid={`card-player-${player.id}`}
                      className="bg-gray-700/30 border border-gray-600/50 rounded-lg p-4 flex items-center space-x-3"
                    >
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-semibold ${
                        player.is_host 
                          ? 'bg-gradient-to-br from-primary to-purple-600' 
                          : 'bg-gradient-to-br from-accent to-yellow-500 text-gray-900'
                      }`}>
                        {player.is_host ? <Crown className="h-4 w-4" /> : player.name.charAt(0).toUpperCase()}
                      </div>
                      <div className="flex-1">
                        <div className="font-medium" data-testid={`text-player-name-${player.id}`}>
                          {player.name}
                          {player.id === playerId && <span className="text-primary ml-1">(You)</span>}
                        </div>
                        <div className="text-xs text-gray-400">
                          {player.is_host ? 'Host' : 'Player'}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Empty Slots */}
                {emptySlots > 0 && (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {Array.from({ length: Math.min(emptySlots, 6) }, (_, i) => (
                      <div
                        key={i}
                        data-testid={`slot-empty-${i}`}
                        className="bg-gray-800/30 border-2 border-dashed border-gray-600/50 rounded-lg p-4 flex items-center justify-center text-gray-500"
                      >
                        <div className="text-center">
                          <UserPlus className="h-6 w-6 mx-auto mb-2" />
                          <div className="text-sm">Waiting for player...</div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Game Info & Controls */}
          <div className="space-y-4">
            {/* Game Settings */}
            <Card className="bg-gradient-to-br from-gray-800/50 to-gray-900/50 backdrop-blur-lg border-gray-700/50 shadow-2xl">
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Settings className="h-5 w-5 text-accent" />
                  <span>Game Settings</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3 text-sm text-gray-300">
                  <div className="flex justify-between">
                    <span>Players:</span>
                    <span className="text-white font-medium">4-12</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Mafia:</span>
                    <span className="text-red-400 font-medium">1-3</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Doctor:</span>
                    <span className="text-green-400 font-medium">1</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Detective:</span>
                    <span className="text-blue-400 font-medium">1</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Start Game Button */}
            {isHost && (
              <Button
                data-testid="button-start-game"
                onClick={handleStartGame}
                disabled={players.length < 4 || isStartingGame}
                className="w-full bg-gradient-to-r from-green-500 to-emerald-500 hover:from-emerald-500 hover:to-green-500 text-white font-semibold py-4 px-6 transition-all duration-300 transform hover:scale-105 shadow-lg hover:shadow-green-500/25"
              >
                <Play className="h-4 w-4 mr-2" />
                {isStartingGame ? "Starting..." : "Start Game"}
              </Button>
            )}

            {/* Share Room Code */}
            <Card className="bg-gradient-to-br from-gray-800/50 to-gray-900/50 backdrop-blur-lg border-gray-700/50 shadow-xl">
              <CardContent className="p-4">
                <div className="text-center">
                  <div className="text-sm text-gray-400 mb-2">Share Room Code</div>
                  <div className="flex items-center space-x-2">
                    <Input
                      data-testid="input-room-code-display"
                      value={roomCode}
                      readOnly
                      className="flex-1 bg-gray-700/50 border-gray-600 text-center font-mono text-lg tracking-widest text-white"
                    />
                    <Button
                      data-testid="button-copy-room-code"
                      onClick={handleCopyRoomCode}
                      size="sm"
                      className="bg-primary hover:bg-purple-600 text-white transition-colors"
                      title="Copy to clipboard"
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            {!isHost && (
              <div className="text-center text-sm text-gray-400">
                Waiting for host to start the game...
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
