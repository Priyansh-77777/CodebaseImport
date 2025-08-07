import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { ROLE_EMOJIS } from '@/types/game';

interface RulesModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function RulesModal({ open, onOpenChange }: RulesModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto bg-gradient-to-br from-gray-800 to-gray-900 border-gray-700">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold text-primary flex items-center space-x-2">
            <span>📖</span>
            <span>How to Play Mafia</span>
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-6 text-gray-300">
          {/* Roles Section */}
          <div>
            <h3 className="text-lg font-semibold text-white mb-3 flex items-center space-x-2">
              <span>🎭</span>
              <span>Roles</span>
            </h3>
            <div className="space-y-4">
              <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4">
                <div className="flex items-center space-x-3 mb-2">
                  <span className="text-red-400 text-xl">{ROLE_EMOJIS.mafia}</span>
                  <span className="font-semibold text-red-400">Mafia</span>
                </div>
                <p className="text-sm">Eliminate townspeople at night. Win when you equal or outnumber the town. You know who your fellow mafia members are.</p>
              </div>
              
              <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-4">
                <div className="flex items-center space-x-3 mb-2">
                  <span className="text-green-400 text-xl">{ROLE_EMOJIS.doctor}</span>
                  <span className="font-semibold text-green-400">Doctor</span>
                </div>
                <p className="text-sm">Save one person each night (including yourself). If you save the mafia's target, they survive. Help the town win.</p>
              </div>
              
              <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-4">
                <div className="flex items-center space-x-3 mb-2">
                  <span className="text-blue-400 text-xl">{ROLE_EMOJIS.detective}</span>
                  <span className="font-semibold text-blue-400">Detective</span>
                </div>
                <p className="text-sm">Investigate one person each night to learn their role. Use this information to help the town identify the mafia.</p>
              </div>
              
              <div className="bg-gray-600/10 border border-gray-600/30 rounded-lg p-4">
                <div className="flex items-center space-x-3 mb-2">
                  <span className="text-gray-400 text-xl">{ROLE_EMOJIS.civilian}</span>
                  <span className="font-semibold text-gray-400">Civilians</span>
                </div>
                <p className="text-sm">Vote during the day to eliminate suspected mafia members. Help the town win by identifying and eliminating all mafia.</p>
              </div>
            </div>
          </div>
          
          {/* Game Flow */}
          <div>
            <h3 className="text-lg font-semibold text-white mb-3 flex items-center space-x-2">
              <span>🔄</span>
              <span>Game Flow</span>
            </h3>
            <div className="space-y-3">
              <div className="flex items-start space-x-3">
                <div className="w-6 h-6 bg-primary rounded-full flex items-center justify-center text-white text-sm font-bold flex-shrink-0 mt-1">1</div>
                <div>
                  <div className="font-medium text-white">🌙 Night Phase</div>
                  <div className="text-sm text-gray-400">Mafia chooses someone to eliminate. Doctor and Detective make their choices secretly.</div>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <div className="w-6 h-6 bg-accent rounded-full flex items-center justify-center text-gray-900 text-sm font-bold flex-shrink-0 mt-1">2</div>
                <div>
                  <div className="font-medium text-white">☀️ Day Phase</div>
                  <div className="text-sm text-gray-400">All players discuss and vote to eliminate someone they suspect is mafia.</div>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center text-white text-sm font-bold flex-shrink-0 mt-1">3</div>
                <div>
                  <div className="font-medium text-white">🔄 Repeat</div>
                  <div className="text-sm text-gray-400">Continue alternating between night and day until one side wins.</div>
                </div>
              </div>
            </div>
          </div>
          
          {/* Win Conditions */}
          <div>
            <h3 className="text-lg font-semibold text-white mb-3 flex items-center space-x-2">
              <span>🏆</span>
              <span>Win Conditions</span>
            </h3>
            <div className="space-y-3">
              <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-3">
                <div className="font-medium text-red-400 mb-1">Mafia Wins</div>
                <div className="text-sm text-gray-400">When mafia members equal or outnumber the remaining townspeople.</div>
              </div>
              <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-3">
                <div className="font-medium text-green-400 mb-1">Town Wins</div>
                <div className="text-sm text-gray-400">When all mafia members have been eliminated.</div>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
