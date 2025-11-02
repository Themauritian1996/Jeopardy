import React, { useState, useEffect } from 'react';
import { Question, Team, GamePhase } from '../types.ts';

interface QuestionModalProps {
  question: Question;
  teams: Team[];
  onClose: (answeredQuestionId: string, markAsAnswered: boolean) => void;
  updateScore: (teamIndex: number, points: number) => void;
  gamePhase: GamePhase;
  setGamePhase: (phase: GamePhase) => void;
  firstResponder: number | null;
  setFirstResponder: (teamIndex: number | null) => void;
}

const Timer: React.FC<{ onTimeUp: () => void }> = ({ onTimeUp }) => {
  const [timeLeft, setTimeLeft] = useState(60);

  useEffect(() => {
    if (timeLeft === 0) {
      onTimeUp();
      return;
    }

    const timerId = setInterval(() => {
      setTimeLeft(timeLeft - 1);
    }, 1000);

    return () => clearInterval(timerId);
  }, [timeLeft, onTimeUp]);

  const progress = (timeLeft / 60) * 100;

  return (
    <div className="w-full bg-gray-700 rounded-full h-4 my-4">
      <div
        className="bg-yellow-400 h-4 rounded-full transition-all duration-1000 linear"
        style={{ width: `${progress}%` }}
      ></div>
      <p className="text-center text-2xl font-mono mt-2">{timeLeft}</p>
    </div>
  );
};


const QuestionModal: React.FC<QuestionModalProps> = ({ question, teams, onClose, updateScore, gamePhase, setGamePhase, firstResponder, setFirstResponder }) => {
  const [showAnswer, setShowAnswer] = useState(false);

  const handleTimeUp = () => {
    setShowAnswer(true);
    setTimeout(() => onClose(question.id, true), 5000);
  };
  
  const handleRuling = (teamIndex: number, isCorrect: boolean) => {
    let points = gamePhase === GamePhase.REBUTTAL ? question.points / 2 : question.points;
    if (!isCorrect) {
      points *= -1;
    }
    
    updateScore(teamIndex, points);

    if (isCorrect || gamePhase === GamePhase.REBUTTAL) {
      setShowAnswer(true);
      setTimeout(() => onClose(question.id, true), 4000);
    } else {
      setGamePhase(GamePhase.REBUTTAL);
      const otherTeam = teamIndex === 0 ? 1 : 0;
      setFirstResponder(otherTeam);
    }
  };

  const renderControls = () => {
    if (showAnswer) return null;

    const teamIndex = firstResponder;
    if (teamIndex === null) {
      return (
        <div className="flex justify-center gap-4 mt-4">
           {teams.map((team, index) => (
                <button key={index} onClick={() => setFirstResponder(index)} className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg">
                    {team.name} a répondu
                </button>
            ))}
        </div>
      );
    }
    
    const points = gamePhase === GamePhase.REBUTTAL ? question.points / 2 : question.points;

    return (
      <div className="text-center mt-6">
        <h3 className="text-xl mb-4">Décision pour {teams[teamIndex].name}:</h3>
        <div className="flex justify-center gap-4">
            <button onClick={() => handleRuling(teamIndex, true)} className="px-6 py-3 bg-green-600 hover:bg-green-700 text-white font-bold rounded-lg">
                Correct (+${points})
            </button>
            <button onClick={() => handleRuling(teamIndex, false)} className="px-6 py-3 bg-red-600 hover:bg-red-700 text-white font-bold rounded-lg">
                Incorrect (-${points})
            </button>
        </div>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center p-4 z-50">
      <div className="relative bg-blue-900 text-white p-8 rounded-lg shadow-2xl w-full max-w-4xl max-h-full overflow-y-auto">
        <button 
          onClick={() => onClose(question.id, false)}
          className="absolute top-2 right-2 text-gray-400 hover:text-white text-4xl font-bold z-10"
          aria-label="Fermer la question"
        >
            &times;
        </button>

        <div className="text-center">
            <h2 className="text-3xl font-bold text-yellow-400 mb-2">{question.points} Points</h2>
            <Timer onTimeUp={handleTimeUp} />
        </div>
        
        {question.media && (
          <div className="my-4 flex justify-center">
            {question.media.type === 'image' ? (
              <img src={question.media.url} alt="Question media" className="max-h-64 rounded-lg" />
            ) : (
              <video src={question.media.url} controls className="max-h-64 rounded-lg" />
            )}
          </div>
        )}

        <p className="text-4xl text-center font-serif my-8 leading-relaxed">
          {question.question}
        </p>

        {showAnswer && (
          <div className="text-center my-6 p-4 bg-gray-900 rounded-lg">
            <h3 className="text-xl text-yellow-400 font-bold">Réponse:</h3>
            <p className="text-3xl font-bold mt-2">{question.answer}</p>
          </div>
        )}

        <div className="mt-auto">
            {!showAnswer && (
                 <button onClick={() => setShowAnswer(true)} className="block mx-auto mb-4 px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white font-semibold rounded-lg">
                    Révéler la réponse
                </button>
            )}
            {renderControls()}
        </div>
      </div>
    </div>
  );
};

export default QuestionModal;