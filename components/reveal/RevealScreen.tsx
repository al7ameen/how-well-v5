'use client';

import { QUESTION_BANK } from '../../lib/questions/bank';
import { GameState } from '../../lib/types/game';
import MoodFace from '../shared/MoodFace';

interface RevealScreenProps {
  gameState: GameState;
  subjectAnswers: { [questionId: string]: number };
  guesses: { [guesserUid: string]: { selectedOptionIndex: number; submittedAt: number } };
  playerNames: { [uid: string]: string };
}

export default function RevealScreen({ 
  gameState, 
  subjectAnswers, 
  guesses,
  playerNames 
}: RevealScreenProps) {
  const currentQuestionId = gameState.roundQuestionIds[gameState.currentQuestionIndex];
  const currentQuestion = QUESTION_BANK.find(q => q.id === currentQuestionId);
  const subjectAnswer = subjectAnswers[currentQuestionId];

  if (!currentQuestion || subjectAnswer === undefined) {
    return <div className="text-center py-12">Loading reveal...</div>;
  }

  const correctAnswer = currentQuestion.options[subjectAnswer];

  return (
    <div className="screen-enter">
      <h2 className="text-center mb-6">Reveal</h2>

      {/* Question */}
      <div className="bg-panel border border-line p-6 rounded mb-6" style={{ borderColor: 'var(--line)', backgroundColor: 'var(--panel)' }}>
        <p className="text-lg text-center">{currentQuestion.text}</p>
      </div>

      {/* Subject's answer */}
      <div className="bg-panel-2 border border-acid p-6 rounded mb-6" style={{ borderColor: 'var(--acid)', backgroundColor: 'var(--panel-2)' }}>
        <p className="label text-center mb-2">Subject's Answer</p>
        <p className="text-center text-xl font-bold" style={{ color: 'var(--acid)' }}>
          {correctAnswer}
        </p>
      </div>

      {/* Guesser results */}
      <div className="space-y-3 mb-6">
        <h3 className="label text-center mb-4">Guesses</h3>
        {Object.entries(guesses).map(([guesserUid, guess]) => {
          const isCorrect = guess.selectedOptionIndex === subjectAnswer;
          const guesserName = playerNames[guesserUid] || 'Unknown';

          return (
            <div
              key={guesserUid}
              className="bg-panel border border-line p-4 rounded flex justify-between items-center"
              style={{
                borderColor: isCorrect ? 'var(--green)' : 'var(--red)',
                backgroundColor: 'var(--panel)',
              }}
            >
              <div className="flex items-center gap-3">
                <span className="text-sm">{guesserName}</span>
                <span 
                  className="text-xs px-2 py-1 rounded"
                  style={{
                    backgroundColor: isCorrect ? 'var(--green)' : 'var(--red)',
                    color: isCorrect ? 'var(--void)' : 'var(--bone)',
                  }}
                >
                  {isCorrect ? 'Correct' : 'Wrong'}
                </span>
              </div>
              {isCorrect && (
                <span className="text-sm font-bold" style={{ color: 'var(--green)' }}>
                  +100
                </span>
              )}
            </div>
          );
        })}
      </div>

      {/* Mood update */}
      <div className="flex flex-col items-center mb-6">
        <MoodFace mood={gameState.mood} size="large" />
        <p className="text-center mt-4">
          <span className="text-muted">Current Mood: </span>
          <span className="font-bold" style={{ color: 'var(--bone)' }}>
            {gameState.mood}/100
          </span>
        </p>
      </div>

      {/* Continue message */}
      <div className="text-center text-muted">
        <p>Next question starting soon...</p>
      </div>
    </div>
  );
}
