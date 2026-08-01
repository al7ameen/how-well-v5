'use client';

import { useState } from 'react';
import { QUESTION_BANK } from '../../lib/questions/bank';
import { Question } from '../../lib/types/question';
import PrimaryButton from '../shared/PrimaryButton';

interface AnswerFormProps {
  questionIds: string[];
  onAnswersLocked: (answers: { [questionId: string]: number }) => void;
}

export default function AnswerForm({ questionIds, onAnswersLocked }: AnswerFormProps) {
  const [answers, setAnswers] = useState<{ [questionId: string]: number }>({});
  const [showConfirmation, setShowConfirmation] = useState(false);

  const selectedQuestions = questionIds
    .map(id => QUESTION_BANK.find(q => q.id === id))
    .filter((q): q is Question => q !== undefined);

  const handleSelectAnswer = (questionId: string, optionIndex: number) => {
    setAnswers(prev => ({
      ...prev,
      [questionId]: optionIndex,
    }));
  };

  const handleLockClick = () => {
    if (Object.keys(answers).length === questionIds.length) {
      setShowConfirmation(true);
    }
  };

  const handleConfirmLock = () => {
    onAnswersLocked(answers);
  };

  const handleCancelLock = () => {
    setShowConfirmation(false);
  };

  const allAnswered = Object.keys(answers).length === questionIds.length;

  if (showConfirmation) {
    return (
      <div className="screen-enter">
        <h2 className="text-center mb-6">Lock Your Answers</h2>
        
        <div className="bg-panel border border-line p-6 rounded mb-6 text-center" style={{ borderColor: 'var(--line)', backgroundColor: 'var(--panel)' }}>
          <div className="w-20 h-20 mx-auto mb-4 rounded-full border-4 flex items-center justify-center" style={{ borderColor: 'var(--red)' }}>
            <svg className="w-10 h-10" fill="currentColor" viewBox="0 0 20 20" style={{ color: 'var(--red)' }}>
              <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
            </svg>
          </div>
          <p className="mb-2" style={{ color: 'var(--bone)' }}>Are you sure?</p>
          <p className="text-sm" style={{ color: 'var(--muted)' }}>You can't change these after locking</p>
        </div>

        <div className="space-y-3">
          <PrimaryButton onClick={handleConfirmLock}>
            Yes, Lock Answers
          </PrimaryButton>
          <button
            onClick={handleCancelLock}
            className="w-full min-h-[48px] rounded border-2 transition-colors"
            style={{
              backgroundColor: 'var(--panel)',
              borderColor: 'var(--line)',
              color: 'var(--muted)',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = 'var(--red)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = 'var(--line)';
            }}
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="screen-enter">
      <h2 className="text-center mb-2">Answer Questions</h2>
      <p className="text-center text-muted mb-6">Answer honestly — no one else sees this until you lock in</p>

      <div className="space-y-6 mb-24">
        {selectedQuestions.map((question, index) => (
          <div key={question.id} className="bg-panel border border-line p-4 rounded">
            <div className="flex items-center gap-2 mb-4">
              <span className="label">{index + 1}</span>
              <p className="text-sm">{question.text}</p>
            </div>

            <div className="space-y-2">
              {question.options.map((option, optionIndex) => {
                const isSelected = answers[question.id] === optionIndex;

                return (
                  <button
                    key={optionIndex}
                    onClick={() => handleSelectAnswer(question.id, optionIndex)}
                    className={`w-full text-left p-3 border-2 rounded transition-all ${
                      isSelected
                        ? 'border-acid bg-panel-2'
                        : 'border-line hover:border-muted bg-panel'
                    }`}
                    style={{
                      borderColor: isSelected ? 'var(--acid)' : 'var(--line)',
                      backgroundColor: isSelected ? 'var(--panel-2)' : 'var(--panel)',
                    }}
                    onMouseEnter={(e) => {
                      if (!isSelected) {
                        e.currentTarget.style.borderColor = 'var(--muted)';
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (!isSelected) {
                        e.currentTarget.style.borderColor = 'var(--line)';
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleSelectAnswer(question.id, optionIndex);
                      }
                    }}
                    role="button"
                    tabIndex={0}
                    aria-pressed={isSelected}
                  >
                    <span className="text-sm">{option}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <div className="fixed bottom-0 left-0 right-0 p-4" style={{ background: 'linear-gradient(to top, var(--void), transparent)' }}>
        <div className="max-w-[460px] mx-auto">
          <div className="flex justify-between items-center mb-4">
            <span style={{ color: 'var(--muted)' }}>
              {Object.keys(answers).length} of {questionIds.length} answered
            </span>
            {allAnswered && (
              <span className="text-sm" style={{ color: 'var(--green)' }}>Ready to lock!</span>
            )}
          </div>
          <PrimaryButton
            onClick={handleLockClick}
            disabled={!allAnswered}
          >
            Lock Answers
          </PrimaryButton>
        </div>
      </div>
    </div>
  );
}
