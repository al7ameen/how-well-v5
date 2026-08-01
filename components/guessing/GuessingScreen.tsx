'use client';

import { useState, useEffect } from 'react';
import { QUESTION_BANK } from '../../lib/questions/bank';
import { GameState } from '../../lib/types/game';
import MoodFace from '../shared/MoodFace';

interface GuessingScreenProps {
  gameState: GameState;
  onGuessSubmitted: (questionId: string, selectedOptionIndex: number) => void;
  isSubject: boolean;
  submittedGuessers: string[];
}

export default function GuessingScreen({ 
  gameState, 
  onGuessSubmitted, 
  isSubject,
  submittedGuessers 
}: GuessingScreenProps) {
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [timeLeft, setTimeLeft] = useState(30);

  const currentQuestionId = gameState.roundQuestionIds[gameState.currentQuestionIndex];
  const currentQuestion = QUESTION_BANK.find(q => q.id === currentQuestionId);

  // Timer effect
  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const handleSubmit = () => {
    if (selectedOption !== null && !hasSubmitted && currentQuestionId) {
      onGuessSubmitted(currentQuestionId, selectedOption);
      setHasSubmitted(true);
    }
  };

  if (isSubject) {
    return (
      <div className="screen-enter">
        <h2 className="text-center mb-2">Spectator View</h2>
        <p className="text-center text-muted mb-8">Guessers are answering now...</p>

        <div className="flex flex-col items-center mb-8">
          <MoodFace mood={gameState.mood} size="large" />
          <p className="text-center mt-4 text-muted">
            Mood: {gameState.mood}/100
          </p>
        </div>

        <div className="bg-panel border border-line p-4 rounded text-center" style={{ borderColor: 'var(--line)', backgroundColor: 'var(--panel)' }}>
          <p className="text-muted">
            {submittedGuessers.length} guessers have answered
          </p>
        </div>
      </div>
    );
  }

  if (!currentQuestion) {
    return <div className="text-center py-12">Loading question...</div>;
  }

  return (
    <div className="screen-enter">
      <div className="flex justify-between items-center mb-4">
        <span className="label">Question {gameState.currentQuestionIndex + 1} of 5</span>
        <div className="flex items-center gap-2">
          <MoodFace mood={gameState.mood} size="small" />
          <span className="text-muted text-sm">{gameState.mood}/100</span>
        </div>
      </div>

      {/* Timer */}
      <div className="mb-6">
        <div className="h-2 bg-panel-2 rounded overflow-hidden">
          <div 
            className="h-full transition-all duration-1000"
            style={{
              width: `${(timeLeft / 30) * 100}%`,
              backgroundColor: timeLeft <= 10 ? 'var(--red-hot)' : 'var(--green)',
            }}
          />
        </div>
        <p className="text-center text-muted text-sm mt-1">
          {timeLeft}s remaining
        </p>
      </div>

      {/* Question */}
      <div className="bg-panel border border-line p-6 rounded mb-6" style={{ borderColor: 'var(--line)', backgroundColor: 'var(--panel)' }}>
        <p className="text-lg">{currentQuestion.text}</p>
      </div>

      {/* Answer options */}
      <div className="space-y-3 mb-24">
        {currentQuestion.options.map((option, index) => {
          const isSelected = selectedOption === index;

          return (
            <button
              key={index}
              onClick={() => {
                if (!hasSubmitted) {
                  setSelectedOption(index);
                }
              }}
              disabled={hasSubmitted}
              className={`w-full text-left p-4 border-2 rounded transition-all ${
                isSelected
                  ? 'border-acid bg-panel-2'
                  : 'border-line hover:border-muted bg-panel'
              } ${hasSubmitted ? 'opacity-50 cursor-not-allowed' : ''}`}
              style={{
                borderColor: isSelected ? 'var(--acid)' : 'var(--line)',
                backgroundColor: isSelected ? 'var(--panel-2)' : 'var(--panel)',
              }}
              onMouseEnter={(e) => {
                if (!hasSubmitted && !isSelected) {
                  e.currentTarget.style.borderColor = 'var(--muted)';
                }
              }}
              onMouseLeave={(e) => {
                if (!hasSubmitted && !isSelected) {
                  e.currentTarget.style.borderColor = 'var(--line)';
                }
              }}
            >
              <span className="text-sm">{option}</span>
            </button>
          );
        })}
      </div>

      {/* Fixed bottom action */}
      <div className="fixed bottom-0 left-0 right-0 p-4" style={{ background: 'linear-gradient(to top, var(--void), transparent)' }}>
        <div className="max-w-[460px] mx-auto">
          {hasSubmitted ? (
            <div className="bg-panel border border-line p-4 rounded text-center" style={{ borderColor: 'var(--line)', backgroundColor: 'var(--panel)' }}>
              <p className="text-muted">
                {submittedGuessers.length} guessers have answered
              </p>
              <p className="text-sm mt-1">Waiting for others...</p>
            </div>
          ) : (
            <button
              onClick={handleSubmit}
              disabled={selectedOption === null}
              className="w-full min-h-[56px] text-bone font-bold text-lg rounded transition-opacity"
              style={{
                background: 'linear-gradient(to right, var(--red), var(--red-hot))',
                opacity: selectedOption === null ? 0.5 : 1,
              }}
              onMouseEnter={(e) => {
                if (selectedOption !== null) {
                  e.currentTarget.style.opacity = '0.9';
                }
              }}
              onMouseLeave={(e) => {
                if (selectedOption !== null) {
                  e.currentTarget.style.opacity = '1';
                }
              }}
            >
              Submit Guess
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
