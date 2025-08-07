import { useLocation } from 'wouter';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useGameState } from '@/hooks/useGameState';
import { Player, ROLE_EMOJIS } from '@/types/game';
import { Home, RotateCcw } from 'lucide-react';

interface GameEndScreenProps {
  roomCode: string;
}

export function GameEndScreen({ roomCode }: GameEndScreenProps) {
  const [, setLocation] = useLocation();
  const { game, players } = useGameState(roomCode);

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

  const isMafiaWin = game.winner === 'mafia';
  const alivePlayers = players.filter(p => p.is_alive);
  const deadPlayers = players.filter(p => !p.is_alive);
  const mafiaCount = alivePlayers.filter(p => p.role === 'mafia').length;
  const townCount = alivePlayers.length - mafiaCount;

  const handlePlayAgain = () => {
    localStorage.removeItem('playerId');
    setLocation('/');
  };

  const handleBackToHome = () => {
    localStorage.removeItem('playerId');
    setLocation('/');
  };

  return (
    <div className="min-h-screen p-4" 
         style={{ background: 'linear-gradient(135deg, hsl(222, 84%, 5%) 0%, hsl(220, 13%, 18%) 50%, hsl(215, 25%, 27%) 100%)' }}>
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Game Result */}
        <Card className={`bg-gradient-to-br ${
          isMafiaWin 
            ? 'from-red-500/20 to-red-900/20 border-red-500/30' 
            : 'from-green-500/20 to-green-900/20 border-green-500/30'
        } shadow-2xl`}>
          <CardContent className="p-8">
            <div className="text-center space-y-6">
              <div className="text-6xl">🎭</div>
              <div>
                <h1 className={`text-4xl font-bold mb-2 ${
                  isMafiaWin ? 'text-red-400' : 'text-green-400'
                }`} data-testid="text-game-result">
                  {isMafiaWin ? 'Mafia Wins!' : 'Town Wins!'}
                </h1>
                <p className="text-xl text-gray-300">
                  {isMafiaWin 
                    ? 'The mafia has eliminated enough townspeople to take control'
                    : 'The town has successfully eliminated all mafia members'
                  }
                </p>
              </div>
              <div className="flex items-center justify-center space-x-8 text-sm">
                <div className="text-center">
                  <div className="text-2xl font-bold text-red-400" data-testid="text-mafia-count">
                    {players.filter(p => p.role === 'mafia').length}
                  </div>
                  <div className="text-gray-400">Mafia</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-gray-400" data-testid="text-town-count">
                    {players.filter(p => p.role !== 'mafia').length}
                  </div>
                  <div className="text-gray-400">Town</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-accent" data-testid="text-days-survived">
                    {game.current_day}
                  </div>
                  <div className="text-gray-400">Days</div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Player Roles Revealed */}
        <Card className="bg-gradient-to-br from-gray-800/50 to-gray-900/50 backdrop-blur-lg border-gray-700/50 shadow-2xl">
          <CardHeader>
            <CardTitle className="text-2xl text-center">Final Roles</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {players.map((player: Player) => (
                <div
                  key={player.id}
                  data-testid={`card-final-role-${player.id}`}
                  className={`rounded-lg p-4 border ${
                    player.role === 'mafia' 
                      ? 'bg-red-500/10 border-red-500/30' 
                      : player.role === 'doctor'
                      ? 'bg-green-500/10 border-green-500/30'
                      : player.role === 'detective'
                      ? 'bg-blue-500/10 border-blue-500/30'
                      : 'bg-gray-500/10 border-gray-500/30'
                  } ${!player.is_alive ? 'opacity-60' : ''}`}
                >
                  <div className="flex items-center space-x-3">
                    <div className={`w-12 h-12 rounded-full flex items-center justify-center text-white font-bold ${
                      player.role === 'mafia' 
                        ? 'bg-gradient-to-br from-red-500 to-red-600' 
                        : player.role === 'doctor'
                        ? 'bg-gradient-to-br from-green-500 to-green-600'
                        : player.role === 'detective'
                        ? 'bg-gradient-to-br from-blue-500 to-blue-600'
                        : 'bg-gradient-to-br from-gray-500 to-gray-600'
                    }`}>
                      {player.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="flex-1">
                      <div className="font-medium text-white" data-testid={`text-final-player-name-${player.id}`}>
                        {player.name}
                      </div>
                      <div className={`text-sm font-medium ${
                        player.role === 'mafia' ? 'text-red-400' :
                        player.role === 'doctor' ? 'text-green-400' :
                        player.role === 'detective' ? 'text-blue-400' :
                        'text-gray-400'
                      }`} data-testid={`text-final-role-${player.id}`}>
                        {player.role && ROLE_EMOJIS[player.role]} {player.role?.charAt(0).toUpperCase()}{player.role?.slice(1)}
                      </div>
                      <div className={`text-xs ${
                        player.is_alive ? 'text-green-400' : 'text-red-400'
                      }`} data-testid={`text-final-status-${player.id}`}>
                        {player.is_alive ? 'Survived' : '💀 Eliminated'}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Game Actions */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Button
            data-testid="button-play-again"
            onClick={handlePlayAgain}
            className="bg-gradient-to-r from-primary to-purple-600 hover:from-purple-600 hover:to-primary text-white font-semibold py-3 px-8 transition-all duration-300 transform hover:scale-105 shadow-lg hover:shadow-primary/25"
          >
            <RotateCcw className="h-4 w-4 mr-2" />
            Play Again
          </Button>
          <Button
            data-testid="button-back-to-home"
            onClick={handleBackToHome}
            variant="secondary"
            className="bg-gray-700 hover:bg-gray-600 text-gray-300 font-semibold py-3 px-8 transition-colors"
          >
            <Home className="h-4 w-4 mr-2" />
            Back to Home
          </Button>
        </div>
      </div>
    </div>
  );
}
