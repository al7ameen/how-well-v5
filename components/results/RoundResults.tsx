'use client';

import { RoundResults as RoundResultsType } from '../../lib/types/game';
import MoodFace from '../shared/MoodFace';
import PrimaryButton from '../shared/PrimaryButton';

interface RoundResultsProps {
  roundResults: any; // Using any since the Cloud Function might have a slightly different structure
  playerNames: { [uid: string]: string };
  currentSubjectName: string;
  nextSubjectName?: string;
  onNextRound: () => void;
  isFinalRound: boolean;
}

export default function RoundResults({ 
  roundResults, 
  playerNames, 
  currentSubjectName,
  nextSubjectName,
  onNextRound,
  isFinalRound
}: RoundResultsProps) {
  const getMoodBandLabel = (mood: number): string => {
    if (mood >= 65) return 'Happy';
    if (mood >= 40) return 'Uneasy';
    if (mood >= 20) return 'Hurt';
    return 'Scared';
  };

  const getMoodBandColor = (mood: number): string => {
    if (mood >= 65) return 'var(--green)';
    if (mood >= 40) return 'var(--amber)';
    if (mood >= 20) return 'var(--muted)';
    return 'var(--red-hot)';
  };

  return (
    <div className="screen-enter">
      <h2 className="text-center mb-6">Round Results</h2>

      {/* Subject's mood outcome */}
      <div className="bg-panel border border-line p-6 rounded mb-6 text-center" style={{ borderColor: 'var(--line)', backgroundColor: 'var(--panel)' }}>
        <p className="label mb-2">{currentSubjectName}'s Mood</p>
        <MoodFace mood={roundResults.finalMood} size="large" />
        <p className="mt-4 text-2xl font-bold" style={{ color: getMoodBandColor(roundResults.finalMood) }}>
          {getMoodBandLabel(roundResults.finalMood)}
        </p>
        <p className="text-muted mt-1">{roundResults.finalMood}/100</p>
      </div>

      {/* Points earned this round */}
      {roundResults.pointsAwarded && (
        <div className="mb-6">
          <h3 className="label text-center mb-4">Points This Round</h3>
          <div className="space-y-2">
            {Object.entries(roundResults.pointsAwarded).map(([uid, points]) => (
              <div
                key={uid}
                className="bg-panel-2 border border-line p-3 rounded flex justify-between items-center"
                style={{ borderColor: 'var(--line)', backgroundColor: 'var(--panel-2)' }}
              >
                <span className="text-sm">{playerNames[uid] || 'Unknown'}</span>
                <span className="font-bold" style={{ color: (points as number) > 0 ? 'var(--green)' : 'var(--muted)' }}>
                  {(points as number) > 0 ? `+${points}` : '0'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Round awards */}
      {roundResults.roundAwards && roundResults.roundAwards.length > 0 && (
        <div className="mb-6">
          <h3 className="label text-center mb-4">Round Awards</h3>
          <div className="space-y-3">
            {roundResults.roundAwards.map((award: any, index: number) => (
              <div
                key={index}
                className="bg-panel border border-acid p-4 rounded text-center"
                style={{ borderColor: 'var(--acid)', backgroundColor: 'var(--panel)' }}
              >
                <p className="label mb-1">{award.type.replace(/_/g, ' ').toUpperCase()}</p>
                <p className="text-lg font-bold" style={{ color: 'var(--acid)' }}>
                  {playerNames[award.recipientUid] || 'Unknown'}
                </p>
                <p className="text-sm text-muted mt-1">{award.description}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Next action */}
      <div className="text-center mb-4">
        {isFinalRound ? (
          <p className="text-muted">Session complete! Showing final leaderboard...</p>
        ) : (
          <p className="text-muted">
            Next: <span className="text-bone">{nextSubjectName || 'Next player'}</span> is up next
          </p>
        )}
      </div>

      {!isFinalRound && (
        <PrimaryButton onClick={onNextRound}>
          Continue
        </PrimaryButton>
      )}
    </div>
  );
}
