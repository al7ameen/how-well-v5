'use client';

import { useState } from 'react';
import { QUESTION_BANK, getQuestionsByCategory } from '../../lib/questions/bank';
import { Question } from '../../lib/types/question';
import PrimaryButton from '../shared/PrimaryButton';

interface QuestionSelectionProps {
  onQuestionsSelected: (questionIds: string[]) => void;
}

export default function QuestionSelection({ onQuestionsSelected }: QuestionSelectionProps) {
  const [selectedQuestions, setSelectedQuestions] = useState<Set<string>>(new Set());
  const [selectedCategories, setSelectedCategories] = useState<Set<string>>(new Set());

  const toggleQuestion = (question: Question) => {
    const newSelected = new Set(selectedQuestions);
    const newCategories = new Set(selectedCategories);

    if (newSelected.has(question.id)) {
      newSelected.delete(question.id);
      // Check if any other questions in this category are still selected
      const categoryQuestions = getQuestionsByCategory(question.category);
      const hasOtherInCategory = categoryQuestions.some(q => newSelected.has(q.id));
      if (!hasOtherInCategory) {
        newCategories.delete(question.category);
      }
    } else {
      // Check if category already has a question selected
      if (newCategories.has(question.category)) {
        return; // Don't allow selection if category already used
      }
      if (newSelected.size >= 5) {
        return; // Don't allow more than 5 questions
      }
      newSelected.add(question.id);
      newCategories.add(question.category);
    }

    setSelectedQuestions(newSelected);
    setSelectedCategories(newCategories);
  };

  const handleContinue = () => {
    if (selectedQuestions.size === 5) {
      // Convert to array and preserve selection order
      const selectedArray = Array.from(selectedQuestions);
      onQuestionsSelected(selectedArray);
    }
  };

  const questionsByCategory = QUESTION_BANK.reduce((acc, question) => {
    if (!acc[question.category]) {
      acc[question.category] = [];
    }
    acc[question.category].push(question);
    return acc;
  }, {} as Record<string, Question[]>);

  const canSelectQuestion = (question: Question) => {
    return !selectedCategories.has(question.category) && selectedQuestions.size < 5;
  };

  return (
    <div className="screen-enter">
      <h2 className="text-center mb-2">Select Questions</h2>
      <p className="text-center text-muted mb-6">Only you can see this</p>

      <div className="space-y-6 mb-24">
        {Object.entries(questionsByCategory).map(([category, questions]) => (
          <div key={category}>
            <h3 className="label mb-3">{category}</h3>
            <div className="space-y-2">
              {questions.map((question) => {
                const isSelected = selectedQuestions.has(question.id);
                const isDisabled = !canSelectQuestion(question) && !isSelected;

              return (
                <button
                  key={question.id}
                  onClick={() => toggleQuestion(question)}
                  disabled={isDisabled}
                  className={`w-full text-left p-4 border-2 rounded transition-all ${
                    isSelected
                      ? 'border-acid bg-panel-2'
                      : isDisabled
                      ? 'border-line opacity-50 cursor-not-allowed'
                      : 'border-line hover:border-muted bg-panel'
                  }`}
                  style={{
                    borderColor: isSelected ? 'var(--acid)' : 'var(--line)',
                    backgroundColor: isSelected ? 'var(--panel-2)' : 'var(--panel)',
                    opacity: isDisabled ? 0.5 : 1,
                  }}
                  onMouseEnter={(e) => {
                    if (!isDisabled && !isSelected) {
                      e.currentTarget.style.borderColor = 'var(--muted)';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!isDisabled && !isSelected) {
                      e.currentTarget.style.borderColor = 'var(--line)';
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      if (!isDisabled) {
                        toggleQuestion(question);
                      }
                    }
                  }}
                  role="button"
                  tabIndex={isDisabled ? -1 : 0}
                  aria-pressed={isSelected}
                  aria-disabled={isDisabled}
                >
                  <p className="text-sm">{question.text}</p>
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
              {selectedQuestions.size} of 5 selected
            </span>
            {selectedQuestions.size === 5 && (
              <span className="text-sm" style={{ color: 'var(--green)' }}>Ready!</span>
            )}
          </div>
          <PrimaryButton
            onClick={handleContinue}
            disabled={selectedQuestions.size !== 5}
          >
            Continue
          </PrimaryButton>
        </div>
      </div>
    </div>
  );
}
