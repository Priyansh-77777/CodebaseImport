import { useState } from 'react';
import { useLocation } from 'wouter';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useGameState } from '@/hooks/useGameState';
import { RulesModal } from './RulesModal';
import { Gamepad, Crown, Users, Clock, BookOpen } from 'lucide-react';

export function HomePage() {
  const [, setLocation] = useLocation();
  const [hostName, setHostName] = useState('');
  const [joinName, setJoinName] = useState('');
  const [joinRoomCode, setJoinRoomCode] = useState('');
  const [showRules, setShowRules] = useState(false);

  const { createGame, joinGame, isCreatingGame, isJoiningGame } = useGameState();

  const handleCreateGame = async () => {
    if (!hostName.trim()) return;

    try {
      const result = await createGame(hostName.trim());
      localStorage.setItem('playerId', result.playerId);
      setLocation(`/lobby/${result.roomCode}`);
    } catch (error) {
      console.error('Error creating game:', error);
    }
  };

  const handleJoinGame = async () => {
    if (!joinName.trim() || !joinRoomCode.trim()) return;

    try {
      const playerId = await joinGame(joinRoomCode.trim().toUpperCase(), joinName.trim());
      localStorage.setItem('playerId', playerId);
      setLocation(`/lobby/${joinRoomCode.trim().toUpperCase()}`);
    } catch (error) {
      console.error('Error joining game:', error);
    }
  };

  return (
    <>
      <div className="min-h-screen flex items-center justify-center p-4" 
           style={{ background: 'linear-gradient(135deg, hsl(222, 84%, 5%) 0%, hsl(220, 13%, 18%) 50%, hsl(215, 25%, 27%) 100%)' }}>
        <div className="w-full max-w-md space-y-8">
          {/* Hero Section */}
          <div className="text-center space-y-4">
            <div className="text-6xl mb-4 animate-pulse">🎭</div>
            <h1 className="text-5xl font-bold bg-gradient-to-r from-primary via-purple-400 to-accent bg-clip-text text-transparent">
              Mafia Nightfall
            </h1>
            <p className="text-gray-300 text-lg">
              The ultimate game of deception and deduction
            </p>
            <div className="flex items-center justify-center space-x-2 text-sm text-gray-400">
              <Users className="h-4 w-4" />
              <span>4-12 Players</span>
              <span>•</span>
              <Clock className="h-4 w-4" />
              <span>20-45 mins</span>
            </div>
          </div>

          {/* Action Cards */}
          <div className="space-y-4">
            {/* Create Game Card */}
            <Card className="bg-gradient-to-br from-gray-800/50 to-gray-900/50 backdrop-blur-lg border-gray-700/50 shadow-2xl hover:shadow-primary/20 transition-all duration-300 hover:scale-105">
              <CardHeader className="text-center">
                <CardTitle className="flex items-center justify-center space-x-2 text-xl font-semibold text-primary">
                  <Crown className="h-5 w-5" />
                  <span>Host a Game</span>
                </CardTitle>
                <CardDescription>Create a new game room and invite your friends</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="hostName">Your Name</Label>
                  <Input
                    id="hostName"
                    data-testid="input-host-name"
                    placeholder="Enter your name"
                    value={hostName}
                    onChange={(e) => setHostName(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleCreateGame()}
                    className="bg-gray-800/50 border-gray-600 focus:ring-primary focus:border-transparent text-white placeholder-gray-400"
                  />
                </div>
                <Button
                  data-testid="button-create-game"
                  onClick={handleCreateGame}
                  disabled={!hostName.trim() || isCreatingGame}
                  className="w-full bg-gradient-to-r from-primary to-purple-600 hover:from-purple-600 hover:to-primary font-semibold transition-all duration-300 transform hover:scale-105 shadow-lg hover:shadow-primary/25"
                >
                  <Crown className="h-4 w-4 mr-2" />
                  {isCreatingGame ? "Creating..." : "Create Game"}
                </Button>
              </CardContent>
            </Card>

            {/* Join Game Card */}
            <Card className="bg-gradient-to-br from-gray-800/50 to-gray-900/50 backdrop-blur-lg border-gray-700/50 shadow-2xl hover:shadow-accent/20 transition-all duration-300 hover:scale-105">
              <CardHeader className="text-center">
                <CardTitle className="flex items-center justify-center space-x-2 text-xl font-semibold text-accent">
                  <Gamepad className="h-5 w-5" />
                  <span>Join a Game</span>
                </CardTitle>
                <CardDescription>Enter a room code to join an existing game</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="joinName">Your Name</Label>
                  <Input
                    id="joinName"
                    data-testid="input-join-name"
                    placeholder="Enter your name"
                    value={joinName}
                    onChange={(e) => setJoinName(e.target.value)}
                    className="bg-gray-800/50 border-gray-600 focus:ring-accent focus:border-transparent text-white placeholder-gray-400"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="roomCode">Room Code</Label>
                  <Input
                    id="roomCode"
                    data-testid="input-room-code"
                    placeholder="ABCD12"
                    value={joinRoomCode}
                    onChange={(e) => setJoinRoomCode(e.target.value.toUpperCase())}
                    onKeyDown={(e) => e.key === 'Enter' && handleJoinGame()}
                    className="bg-gray-800/50 border-gray-600 focus:ring-accent focus:border-transparent text-white placeholder-gray-400 font-mono text-center text-lg tracking-widest"
                    maxLength={6}
                  />
                </div>
                <Button
                  data-testid="button-join-game"
                  onClick={handleJoinGame}
                  disabled={!joinName.trim() || !joinRoomCode.trim() || isJoiningGame}
                  className="w-full bg-gradient-to-r from-accent to-yellow-500 hover:from-yellow-500 hover:to-accent text-gray-900 font-semibold transition-all duration-300 transform hover:scale-105 shadow-lg hover:shadow-accent/25"
                >
                  <Gamepad className="h-4 w-4 mr-2" />
                  {isJoiningGame ? "Joining..." : "Join Game"}
                </Button>
              </CardContent>
            </Card>
          </div>

          {/* How to Play Button */}
          <div className="text-center">
            <Button
              data-testid="button-show-rules"
              variant="ghost"
              onClick={() => setShowRules(true)}
              className="text-gray-400 hover:text-white transition-colors duration-200"
            >
              <BookOpen className="h-4 w-4 mr-2" />
              How to Play
            </Button>
          </div>
        </div>
      </div>

      <RulesModal open={showRules} onOpenChange={setShowRules} />
    </>
  );
}
