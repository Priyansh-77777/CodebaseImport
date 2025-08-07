import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useGameState } from '@/hooks/useGameState';
import { Player } from '@/types/game';
import { Hash, Clock, Calendar, Vote } from 'lucide-react';

interface VotingPhaseProps {
  roomCode: string;
}

export function VotingPhase({ roomCode }: VotingPhaseProps) {
  const playerId = localStorage.getItem('playerId') || '';
  const { game, players, submitAction, isSubmittingAction } = useGameState(roomCode);
  const [selectedVote, setSelectedVote] = useState<string | null>(null);

  const currentPlayer = players.find(p => p.id === playerId);
  const alivePlayers = players.filter(p => p.is_alive);

  // Count votes
  const voteCount: Record<string, number> = {};
  const votesByPlayer: Record<string, string> = {};
  
  players.forEach(player => {
    if (player.vote_target && alivePlayers.find(p => p.id === player.vote_target)) {
      voteCount[player.vote_target] = (voteCount[player.vote_target] || 0) + 1;
      votesByPlayer[player.id] = player.vote_target;
    }
  });

  const currentVote = currentPlayer?.vote_target;
  const totalVotes = Object.values(voteCount).reduce((sum, count) => sum + count, 0);
  const leadingPlayer = Object.entries(voteCount).reduce((leading, [playerId, count]) => 
    count > (leading[1] || 0) ? [playerId, count] : leading, ['', 0]
  );

  const submitVote = async () => {
    if (!selectedVote) return;

    try {
      await submitAction(roomCode, playerId, 'vote', selectedVote);
      setSelectedVote(null);
    } catch (error) {
      console.error('Error submitting vote:', error);
    }
  };

  const getTimeRemaining = () => {
    if (!game?.phase_end_time) return '00:00';
    
    const endTime = new Date(game.phase_end_time).getTime();
    const now = Date.now();
    const remaining = Math.max(0, endTime - now);
    
    const minutes = Math.floor(remaining / 60000);
    const seconds = Math.floor((remaining % 60000) / 1000);
    
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  };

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

  return (
    <div className="min-h-screen p-4" 
         style={{ background: 'linear-gradient(135deg, hsl(222, 84%, 5%) 0%, hsl(220, 13%, 18%) 50%, hsl(215, 25%, 27%) 100%)' }}>
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Voting Header */}
        <Card className="bg-gradient-to-br from-gray-800/50 to-gray-900/50 backdrop-blur-lg border-gray-700/50 shadow-2xl">
          <CardHeader className="text-center space-y-4">
            <div className="flex items-center justify-center space-x-3 text-3xl font-bold">
              <span className="text-2xl">☀️</span>
              <span className="bg-gradient-to-r from-accent to-yellow-400 bg-clip-text text-transparent">
                Day Phase - Voting
              </span>
            </div>
            <div className="text-gray-300">
              The town must decide who to eliminate. Choose carefully...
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
            <div className="inline-flex items-center space-x-2 bg-accent/20 border border-accent/30 rounded-lg px-3 py-1 text-accent">
              <Vote className="h-4 w-4" />
              <span className="text-sm">Voting Phase - {getTimeRemaining()} remaining</span>
            </div>
          </CardHeader>
        </Card>

        {/* Voting Results */}
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <Card className="bg-gradient-to-br from-gray-800/50 to-gray-900/50 backdrop-blur-lg border-gray-700/50 shadow-2xl">
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Vote className="h-5 w-5 text-accent" />
                  <span>Cast Your Vote</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid gap-4 sm:grid-cols-2">
                  {alivePlayers.map((player: Player) => {
                    const votes = voteCount[player.id] || 0;
                    const isSelected = selectedVote === player.id;
                    const hasCurrentVote = currentVote === player.id;
                    
                    return (
                      <div
                        key={player.id}
                        data-testid={`card-vote-${player.id}`}
                        className={`bg-gray-700/30 border rounded-lg p-4 cursor-pointer transition-all hover:scale-105 ${
                          isSelected 
                            ? 'border-accent/50 bg-accent/10 hover:bg-accent/15' 
                            : hasCurrentVote
                            ? 'border-primary/50 bg-primary/10'
                            : 'border-gray-600/50 hover:border-accent/50 hover:bg-accent/5'
                        }`}
                        onClick={() => {
                          if (currentPlayer.is_alive && player.id !== playerId) {
                            setSelectedVote(isSelected ? null : player.id);
                          }
                        }}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-3">
                            <div className="w-10 h-10 bg-gradient-to-br from-gray-600 to-gray-700 rounded-full flex items-center justify-center text-white font-bold">
                              {player.name.charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <div className="font-medium text-white" data-testid={`text-vote-player-name-${player.id}`}>
                                {player.name}
                                {player.id === playerId && <span className="text-gray-400 ml-1">(You)</span>}
                              </div>
                              <div className="text-xs text-gray-400">
                                {votes} vote{votes !== 1 ? 's' : ''}
                                {hasCurrentVote && <span className="text-primary ml-1">• Your vote</span>}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center space-x-1">
                            {Array.from({ length: 3 }, (_, i) => (
                              <div
                                key={i}
                                className={`w-2 h-2 rounded-full ${
                                  i < votes ? 'bg-accent' : 'bg-gray-500 opacity-30'
                                }`}
                              />
                            ))}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Vote Action */}
                {selectedVote && selectedVote !== currentVote && (
                  <div className="mt-6 p-4 bg-accent/10 border border-accent/30 rounded-lg">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-medium text-white">
                          Vote for {players.find(p => p.id === selectedVote)?.name}
                        </div>
                        <div className="text-sm text-gray-400">
                          {currentVote ? 'This will change your current vote' : 'Cast your vote'}
                        </div>
                      </div>
                      <div className="flex space-x-2">
                        <Button
                          data-testid="button-submit-vote"
                          onClick={submitVote}
                          disabled={isSubmittingAction}
                          className="bg-accent hover:bg-accent/80 text-gray-900 font-semibold"
                        >
                          {isSubmittingAction ? 'Voting...' : 'Vote'}
                        </Button>
                        <Button
                          data-testid="button-cancel-vote"
                          variant="ghost"
                          onClick={() => setSelectedVote(null)}
                          className="text-gray-400"
                        >
                          Cancel
                        </Button>
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Voting Info */}
          <div className="space-y-4">
            {/* Vote Summary */}
            <Card className="bg-gradient-to-br from-gray-800/50 to-gray-900/50 backdrop-blur-lg border-gray-700/50 shadow-2xl">
              <CardHeader>
                <CardTitle className="text-lg flex items-center space-x-2">
                  <span>📊</span>
                  <span>Vote Summary</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-400">Total Votes:</span>
                    <span className="text-white font-medium" data-testid="text-total-votes">
                      {totalVotes}/{alivePlayers.length}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-400">Leading:</span>
                    <span className="text-white font-medium" data-testid="text-leading-player">
                      {leadingPlayer[0] ? 
                        `${players.find(p => p.id === leadingPlayer[0])?.name} (${leadingPlayer[1]} votes)` :
                        'None'
                      }
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-400">Time Left:</span>
                    <span className="text-accent font-medium" data-testid="text-voting-time-left">
                      {getTimeRemaining()}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Current Vote */}
            {currentVote && (
              <Card className="bg-gradient-to-br from-gray-800/50 to-gray-900/50 backdrop-blur-lg border-gray-700/50 shadow-2xl">
                <CardContent className="p-6">
                  <div className="text-center space-y-3">
                    <div className="text-sm text-gray-400">Your current vote:</div>
                    <div className="inline-flex items-center space-x-2 bg-primary/20 border border-primary/30 rounded-lg px-3 py-2">
                      <Vote className="h-4 w-4 text-primary" />
                      <span className="text-primary font-medium" data-testid="text-current-vote">
                        {players.find(p => p.id === currentVote)?.name}
                      </span>
                    </div>
                    <div className="text-xs text-gray-500">
                      You can change your vote by selecting another player
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Voting Rules */}
            <Card className="bg-gradient-to-br from-gray-800/50 to-gray-900/50 backdrop-blur-lg border-gray-700/50 shadow-2xl">
              <CardHeader>
                <CardTitle className="text-lg flex items-center space-x-2">
                  <span>⚖️</span>
                  <span>Voting Rules</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 text-sm text-gray-300">
                  <div className="flex items-start space-x-2">
                    <div className="w-1 h-1 bg-gray-500 rounded-full mt-2 flex-shrink-0"></div>
                    <div>Majority vote eliminates a player</div>
                  </div>
                  <div className="flex items-start space-x-2">
                    <div className="w-1 h-1 bg-gray-500 rounded-full mt-2 flex-shrink-0"></div>
                    <div>Ties result in no elimination</div>
                  </div>
                  <div className="flex items-start space-x-2">
                    <div className="w-1 h-1 bg-gray-500 rounded-full mt-2 flex-shrink-0"></div>
                    <div>You can change your vote anytime</div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
