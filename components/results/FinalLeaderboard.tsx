'use client';

import { Player } from '../../lib/types/room';
import { Award } from '../../lib/types/game';
import PrimaryButton from '../shared/PrimaryButton';

interface FinalLeaderboardProps {
  players: { [uid: string]: Player };
  sessionAwards: Award[];
  gameSessionAwards?: any[];
  onNewRoom: () => void;
}

export default function FinalLeaderboard({ 
  players, 
  sessionAwards,
  gameSessionAwards,
  onNewRoom 
}: FinalLeaderboardProps) {
  const sortedPlayers = Object.values(players).sort((a, b) => b.totalScore - a.totalScore);
  const winner = sortedPlayers[0];
  
  // Use game session awards if available, otherwise use the prop
  const awardsToShow = gameSessionAwards || sessionAwards;

  return (
    <div className="screen-enter">
      <h2 className="text-center mb-6">Final Leaderboard</h2>

      {/* Winner highlight */}
      {winner && (
        <div className="bg-panel-2 border border-acid p-6 rounded mb-6 text-center" style={{ borderColor: 'var(--acid)', backgroundColor: 'var(--panel-2)' }}>
          <p className="label mb-2">🏆 Champion</p>
          <p className="text-3xl font-bold mb-2" style={{ color: 'var(--acid)' }}>
            {winner.name}
          </p>
          <p className="text-2xl" style={{ color: 'var(--bone)' }}>
            {winner.totalScore} points
          </p>
        </div>
      )}

      {/* Full leaderboard */}
      <div className="space-y-2 mb-6">
        {sortedPlayers.map((player, index) => (
          <div
            key={player.name}
            className={`bg-panel border border-line p-4 rounded flex justify-between items-center ${
              index === 0 ? 'border-acid' : ''
            }`}
            style={{
              borderColor: index === 0 ? 'var(--acid)' : 'var(--line)',
              backgroundColor: 'var(--panel)',
            }}
          >
            <div className="flex items-center gap-3">
              <span className="label w-6">#{index + 1}</span>
              <span className="text-sm">{player.name}</span>
            </div>
            <span className="font-bold" style={{ color: 'var(--bone)' }}>
              {player.totalScore}
            </span>
          </div>
        ))}
      </div>

      {/* Session awards */}
      {awardsToShow && awardsToShow.length > 0 && (
        <div className="mb-6">
          <h3 className="label text-center mb-4">Session Awards</h3>
          <div className="space-y-3">
            {awardsToShow.map((award, index) => (
              <div
                key={index}
                className="bg-panel border border-line p-4 rounded text-center"
                style={{ borderColor: 'var(--line)', backgroundColor: 'var(--panel)' }}
              >
                <p className="label mb-1">{award.type.replace(/_/g, ' ').toUpperCase()}</p>
                <p className="text-lg font-bold" style={{ color: 'var(--bone)' }}>
                  {players[award.recipientUid]?.name || 'Unknown'}
                </p>
                <p className="text-sm text-muted mt-1">{award.description}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* New room button */}
      <PrimaryButton onClick={onNewRoom}>
        Create New Room
      </PrimaryButton>
    </div>
  );
}
