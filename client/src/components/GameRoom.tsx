import { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useGameState } from '@/hooks/useGameState';
import { Player, ROLE_DESCRIPTIONS, ROLE_EMOJIS, PHASE_EMOJIS } from '@/types/game';
import { VotingPhase } from './VotingPhase';
import { GameEndScreen } from './GameEndScreen';
import { Hash, Clock, Calendar } from 'lucide-react';

interface GameRoomProps {
  roomCode: string;
}

export function GameRoom({ roomCode }: GameRoomProps) {
  const [, setLocation] = useLocation();
  const playerId = localStorage.getItem('playerId') || '';
  
  const { game, players, events, submitAction, isSubmittingAction } = useGameState(roomCode);
  const [selectedTarget, setSelectedTarget] = useState<string | null>(null);
  
  const currentPlayer = players.find(p => p.id === playerId);
  const alivePlayers = players.filter(p => p.is_alive);
  const deadPlayers = players.filter(p => !p.is_alive);

  // Auto-advance phase timer
  useEffect(() => {
    if (!game?.phase_end_time) return;

    const endTime = new Date(game.phase_end_time).getTime();
    const checkTime = () => {
      const now = Date.now();
      if (now >= endTime) {
        // Phase should advance - the server polling will handle this
        return;
      }
    };

    const interval = setInterval(checkTime, 1000);
    return () => clearInterval(interval);
  }, [game?.phase_end_time]);

  if (!game || !currentPlayer) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading game...</p>
        </div>
      </div>
    );
  }

  // Show different phases
  if (game.current_phase === 'ended') {
    return <GameEndScreen roomCode={roomCode} />;
  }

  if (game.current_phase === 'voting') {
    return <VotingPhase roomCode={roomCode} />;
  }

  const isNightPhase = game.current_phase === 'night';
  const isDayPhase = game.current_phase === 'day';

  const canAct = () => {
    if (!currentPlayer.is_alive || game.current_phase === 'ended') return false;
    
    if (isNightPhase) {
      return ['mafia', 'doctor', 'detective'].includes(currentPlayer.role || '') && !currentPlayer.has_acted;
    }
    
    return false;
  };

  const getActionText = () => {
    if (!currentPlayer.role) return '';

    if (isNightPhase) {
      switch (currentPlayer.role) {
        case 'mafia':
          return '🔪 Choose someone to eliminate';
        case 'doctor':
          return '🏥 Choose someone to save';
        case 'detective':
          return '🔍 Choose someone to investigate';
        default:
          return '😴 Wait for the night to end';
      }
    }

    return '';
  };

  const submitNightAction = async () => {
    if (!selectedTarget || !currentPlayer.role) return;

    let actionType = '';
    switch (currentPlayer.role) {
      case 'mafia':
        actionType = 'kill';
        break;
      case 'doctor':
        actionType = 'heal';
        break;
      case 'detective':
        actionType = 'investigate';
        break;
      default:
        return;
    }

    try {
      await submitAction(roomCode, playerId, actionType, selectedTarget);
      setSelectedTarget(null);
    } catch (error) {
      console.error('Error submitting action:', error);
    }
  };

  const getTimeRemaining = () => {
    if (!game.phase_end_time) return '00:00';
    
    const endTime = new Date(game.phase_end_time).getTime();
    const now = Date.now();
    const remaining = Math.max(0, endTime - now);
    
    const minutes = Math.floor(remaining / 60000);
    const seconds = Math.floor((remaining % 60000) / 1000);
    
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  };

  return (
    <div className="min-h-screen p-4" 
         style={{ background: 'linear-gradient(135deg, hsl(222, 84%, 5%) 0%, hsl(220, 13%, 18%) 50%, hsl(215, 25%, 27%) 100%)' }}>
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Game Phase Header */}
        <Card className="bg-gradient-to-br from-gray-800/50 to-gray-900/50 backdrop-blur-lg border-gray-700/50 shadow-2xl">
          <CardHeader className="text-center space-y-4">
            <div className="flex items-center justify-center space-x-3 text-3xl font-bold">
              <span className="text-2xl">{PHASE_EMOJIS[game.current_phase]}</span>
              <span className={`bg-gradient-to-r ${
                isNightPhase ? 'from-primary to-purple-400' : 'from-accent to-yellow-400'
              } bg-clip-text text-transparent`}>
                {isNightPhase ? 'Night Phase' : 'Day Phase - Discussion'}
              </span>
            </div>
            <div className="flex items-center justify-center space-x-6 text-gray-300">
              <div className="flex items-center space-x-2">
                <Hash className="h-4 w-4" />
                <span className="font-mono" data-testid="text-room-code">{roomCode}</span>
              </div>
              <div className="flex items-center space-x-2">
                <Clock className="h-4 w-4" />
                <span data-testid="text-time-remaining">{getTimeRemaining()}</span>
              </div>
              <div className="flex items-center space-x-2">
                <Calendar className="h-4 w-4" />
                <span>Day <span data-testid="text-current-day">{game.current_day}</span></span>
              </div>
            </div>
            <div className={`inline-flex items-center space-x-2 ${
              isNightPhase ? 'bg-primary/20 border-primary/30 text-primary' : 'bg-accent/20 border-accent/30 text-accent'
            } border rounded-lg px-3 py-1`}>
              <div className={`w-2 h-2 ${
                isNightPhase ? 'bg-primary' : 'bg-accent'
              } rounded-full animate-pulse`}></div>
              <span className="text-sm">
                {isNightPhase ? 'Mafia & Special Roles Acting...' : 'Town Discussion Time'}
              </span>
            </div>
          </CardHeader>
        </Card>

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Players Grid */}
          <div className="lg:col-span-2">
            <Card className="bg-gradient-to-br from-gray-800/50 to-gray-900/50 backdrop-blur-lg border-gray-700/50 shadow-2xl">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center space-x-2">
                    <span>Players ({alivePlayers.length} alive)</span>
                  </CardTitle>
                  {currentPlayer.role && (
                    <Badge 
                      variant="secondary" 
                      className={`${
                        currentPlayer.role === 'mafia' ? 'bg-red-500/20 text-red-400 border-red-500/30' :
                        currentPlayer.role === 'doctor' ? 'bg-green-500/20 text-green-400 border-green-500/30' :
                        currentPlayer.role === 'detective' ? 'bg-blue-500/20 text-blue-400 border-blue-500/30' :
                        'bg-gray-500/20 text-gray-400 border-gray-500/30'
                      } gap-1`}
                    >
                      {ROLE_EMOJIS[currentPlayer.role]}
                      {currentPlayer.role.charAt(0).toUpperCase() + currentPlayer.role.slice(1)}
                    </Badge>
                  )}
                </div>
                {currentPlayer.role && (
                  <p className="text-sm text-gray-400">
                    {ROLE_DESCRIPTIONS[currentPlayer.role]}
                  </p>
                )}
              </CardHeader>
              <CardContent>
                {/* Alive Players */}
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 mb-6">
                  {alivePlayers.map((player: Player) => (
                    <div
                      key={player.id}
                      data-testid={`card-player-${player.id}`}
                      className={`p-4 rounded-lg border cursor-pointer transition-all ${
                        selectedTarget === player.id
                          ? 'border-primary bg-primary/10'
                          : 'border-gray-600/50 bg-gray-700/30 hover:bg-gray-600/30'
                      } ${player.id === playerId ? 'ring-2 ring-primary/30' : ''}`}
                      onClick={() => {
                        if (canAct() && player.id !== playerId) {
                          setSelectedTarget(selectedTarget === player.id ? null : player.id);
                        }
                      }}
                    >
                      <div className="text-center">
                        <div className="w-12 h-12 bg-gradient-to-br from-gray-600 to-gray-700 rounded-full flex items-center justify-center text-white text-lg font-bold mx-auto mb-2">
                          {player.name.charAt(0).toUpperCase()}
                        </div>
                        <div className="font-medium text-white" data-testid={`text-player-name-${player.id}`}>
                          {player.name}
                        </div>
                        {player.id === playerId && (
                          <Badge variant="outline" className="text-xs mt-1">You</Badge>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Dead Players */}
                {deadPlayers.length > 0 && (
                  <>
                    <div className="border-t border-gray-700/50 pt-4">
                      <h4 className="text-sm font-medium text-gray-400 mb-3">Eliminated</h4>
                      <div className="flex flex-wrap gap-2">
                        {deadPlayers.map((player: Player) => (
                          <Badge
                            key={player.id}
                            data-testid={`badge-eliminated-${player.id}`}
                            variant="secondary"
                            className="opacity-60"
                          >
                            💀 {player.name}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Game Controls & Info */}
          <div className="space-y-4">
            {/* Your Role Card */}
            {currentPlayer.role && (
              <Card className={`bg-gradient-to-br ${
                currentPlayer.role === 'mafia' ? 'from-red-500/20 to-red-900/20 border-red-500/30' :
                currentPlayer.role === 'doctor' ? 'from-green-500/20 to-green-900/20 border-green-500/30' :
                currentPlayer.role === 'detective' ? 'from-blue-500/20 to-blue-900/20 border-blue-500/30' :
                'from-gray-500/20 to-gray-900/20 border-gray-500/30'
              } shadow-2xl`}>
                <CardContent className="p-6">
                  <div className="text-center space-y-3">
                    <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto ${
                      currentPlayer.role === 'mafia' ? 'bg-gradient-to-br from-red-500 to-red-600' :
                      currentPlayer.role === 'doctor' ? 'bg-gradient-to-br from-green-500 to-green-600' :
                      currentPlayer.role === 'detective' ? 'bg-gradient-to-br from-blue-500 to-blue-600' :
                      'bg-gradient-to-br from-gray-500 to-gray-600'
                    }`}>
                      <span className="text-white text-2xl">{ROLE_EMOJIS[currentPlayer.role]}</span>
                    </div>
                    <div>
                      <h3 className={`text-xl font-bold ${
                        currentPlayer.role === 'mafia' ? 'text-red-400' :
                        currentPlayer.role === 'doctor' ? 'text-green-400' :
                        currentPlayer.role === 'detective' ? 'text-blue-400' :
                        'text-gray-400'
                      }`}>
                        {currentPlayer.role.charAt(0).toUpperCase() + currentPlayer.role.slice(1)}
                      </h3>
                      <p className="text-sm text-gray-300">
                        {ROLE_DESCRIPTIONS[currentPlayer.role]}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Action Panel */}
            {canAct() && (
              <Card className="bg-gradient-to-br from-gray-800/50 to-gray-900/50 backdrop-blur-lg border-gray-700/50 shadow-2xl">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center space-x-2">
                    <span>{ROLE_EMOJIS[currentPlayer.role!]}</span>
                    <span>Your Action</span>
                  </CardTitle>
                  <p className="text-sm text-gray-400">{getActionText()}</p>
                </CardHeader>
                <CardContent>
                  {selectedTarget ? (
                    <div className="space-y-3">
                      <div className="bg-gray-700/50 border border-gray-600 rounded-lg p-3">
                        <p className="text-sm text-gray-300">
                          <strong className="text-white">Target:</strong>{' '}
                          {players.find(p => p.id === selectedTarget)?.name}
                        </p>
                      </div>
                      <div className="flex space-x-2">
                        <button
                          data-testid="button-submit-action"
                          onClick={submitNightAction}
                          disabled={isSubmittingAction}
                          className={`flex-1 font-semibold py-2 px-4 rounded-lg transition-all duration-300 transform hover:scale-105 shadow-lg ${
                            currentPlayer.role === 'mafia' 
                              ? 'bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-500 text-white'
                              : currentPlayer.role === 'doctor'
                              ? 'bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-500 text-white'
                              : 'bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-500 text-white'
                          }`}
                        >
                          <span className="mr-2">{ROLE_EMOJIS[currentPlayer.role!]}</span>
                          {isSubmittingAction ? 'Submitting...' : 
                           currentPlayer.role === 'mafia' ? 'Eliminate' :
                           currentPlayer.role === 'doctor' ? 'Heal' : 'Investigate'}
                        </button>
                        <button
                          data-testid="button-clear-selection"
                          onClick={() => setSelectedTarget(null)}
                          className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-gray-300 rounded-lg transition-colors"
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center text-gray-400 py-4">
                      Select a player to target
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Game Log */}
            <Card className="bg-gradient-to-br from-gray-800/50 to-gray-900/50 backdrop-blur-lg border-gray-700/50 shadow-2xl">
              <CardHeader>
                <CardTitle className="text-lg flex items-center space-x-2">
                  <span>📜</span>
                  <span>Game Log</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 text-sm max-h-48 overflow-y-auto">
                  {events.slice(-10).reverse().map((event) => (
                    <div
                      key={event.id}
                      data-testid={`log-event-${event.id}`}
                      className="flex items-start space-x-2 text-gray-300"
                    >
                      <div className="w-1 h-1 bg-gray-500 rounded-full mt-2 flex-shrink-0"></div>
                      <div>{event.description}</div>
                    </div>
                  ))}
                  {events.length === 0 && (
                    <div className="text-gray-500 text-center py-4">No events yet</div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
