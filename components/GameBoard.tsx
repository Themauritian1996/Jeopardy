import React from 'react';
import { Category, Question } from '../types.ts';

interface GameBoardProps {
  categories: Category[];
  answeredQuestions: Set<string>;
  onQuestionSelect: (question: Question, categoryIndex: number, questionIndex: number) => void;
  editMode: boolean;
}

const GameBoard: React.FC<GameBoardProps> = ({ categories, answeredQuestions, onQuestionSelect, editMode }) => {
  return (
    <div className="grid grid-cols-5 gap-2 p-4 max-w-7xl mx-auto">
      {categories.map((category, categoryIndex) => (
        <div key={category.title} className="flex flex-col gap-2">
          {/* Header */}
          <div className="bg-blue-900 h-24 flex items-center justify-center text-center font-bold text-sm md:text-xl p-2 rounded-t-md shadow-md">
            {category.title.toUpperCase()}
          </div>
          {/* Questions */}
          {category.questions.map((question, questionIndex) => {
            const isAnswered = answeredQuestions.has(question.id);
            const isClickable = !isAnswered || editMode;

            return (
              <div
                key={question.id}
                onClick={() => isClickable && onQuestionSelect(question, categoryIndex, questionIndex)}
                className={`h-20 flex items-center justify-center rounded-md shadow-md transition-all duration-200 group relative ${
                  isAnswered && !editMode
                    ? 'bg-gray-900 opacity-50'
                    : 'bg-blue-800 hover:bg-blue-700 hover:scale-105'
                } ${isClickable ? 'cursor-pointer' : 'cursor-default'}`}
              >
                 {editMode && (
                    <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity rounded-md">
                       <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.5L14.732 3.732z" /></svg>
                    </div>
                  )}

                {!isAnswered ? (
                  <span className="text-3xl font-bold text-yellow-400">${question.points}</span>
                ) : editMode ? (
                  <span className="text-3xl font-bold text-yellow-400 opacity-70">${question.points}</span>
                ) : null}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
};

export default GameBoard;