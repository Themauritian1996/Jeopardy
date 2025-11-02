import React, { useState, useCallback } from 'react';
import GameBoard from './components/GameBoard.tsx';
import Scoreboard from './components/Scoreboard.tsx';
import QuestionModal from './components/QuestionModal.tsx';
import EditQuestionModal from './components/EditQuestionModal.tsx';
import { GAME_DATA } from './data/gameData.ts';
import { Team, Question, GamePhase, Category } from './types.ts';

const initialTeams: Team[] = [
  { name: 'Équipe 1', score: 0 },
  { name: 'Équipe 2', score: 0 },
];

function App() {
  const [teams, setTeams] = useState<Team[]>(initialTeams);
  const [currentTurn, setCurrentTurn] = useState<number>(0);
  const [activeQuestion, setActiveQuestion] = useState<Question | null>(null);
  const [answeredQuestions, setAnsweredQuestions] = useState<Set<string>>(new Set());
  const [gamePhase, setGamePhase] = useState<GamePhase>(GamePhase.SELECTING);
  const [firstResponder, setFirstResponder] = useState<number | null>(null);
  
  const [gameData, setGameData] = useState<Category[]>(GAME_DATA);
  const [editMode, setEditMode] = useState<boolean>(false);
  const [editingQuestion, setEditingQuestion] = useState<{ categoryIndex: number; questionIndex: number } | null>(null);

  const handleQuestionSelect = (question: Question, categoryIndex: number, questionIndex: number) => {
    if (editMode) {
      setEditingQuestion({ categoryIndex, questionIndex });
    } else {
      setActiveQuestion(question);
      setGamePhase(GamePhase.QUESTION_OPEN);
      setFirstResponder(currentTurn);
    }
  };

  const handleCloseModal = useCallback((questionId: string, markAsAnswered: boolean) => {
    setActiveQuestion(null);
    if (markAsAnswered) {
      setAnsweredQuestions((prev) => new Set(prev).add(questionId));
    }
    // Only switch turns if the question was actually played
    if (markAsAnswered) {
        setCurrentTurn((prev) => (prev + 1) % teams.length);
    }
    setGamePhase(GamePhase.SELECTING);
    setFirstResponder(null);
  }, [teams.length]);

  const updateScore = useCallback((teamIndex: number, points: number) => {
    setTeams((prevTeams) =>
      prevTeams.map((team, index) =>
        index === teamIndex ? { ...team, score: team.score + points } : team
      )
    );
  }, []);
  
  const handleTeamNameChange = (teamIndex: number, newName: string) => {
    setTeams(prevTeams => 
      prevTeams.map((team, index) => 
        index === teamIndex ? { ...team, name: newName } : team
      )
    );
  };

  const handleUpdateQuestion = (updatedQuestion: Question, categoryIndex: number, questionIndex: number) => {
    setGameData(prevData => {
      const newData = JSON.parse(JSON.stringify(prevData));
      newData[categoryIndex].questions[questionIndex] = updatedQuestion;
      return newData;
    });
    setEditingQuestion(null);
  };

  const resetGame = () => {
    setTeams(initialTeams);
    setCurrentTurn(0);
    setActiveQuestion(null);
    setAnsweredQuestions(new Set());
    setGamePhase(GamePhase.SELECTING);
    setFirstResponder(null);
    setGameData(GAME_DATA);
    setEditMode(false);
  }

  return (
    <div className="min-h-screen bg-gray-900 text-white font-sans flex flex-col">
      <header className="text-center p-4 bg-gray-800 shadow-lg">
        <h1 className="text-4xl md:text-6xl font-extrabold tracking-wider text-yellow-400" style={{fontFamily: `'Georgia', serif`}}>
          JEOPARDY PRO
        </h1>
      </header>
      
      <main className="flex-grow flex flex-col items-center justify-center p-4">
        <Scoreboard teams={teams} currentTurn={currentTurn} onTeamNameChange={handleTeamNameChange} />
        
        <div className="w-full max-w-7xl mx-auto flex justify-end mb-4 pr-4">
            <label htmlFor="editModeToggle" className="flex items-center cursor-pointer">
                <span className="mr-3 text-sm font-medium">Mode Édition</span>
                <div className="relative">
                    <input type="checkbox" id="editModeToggle" className="sr-only" checked={editMode} onChange={() => setEditMode(!editMode)} />
                    <div className="block bg-gray-600 w-14 h-8 rounded-full"></div>
                    <div className={`dot absolute left-1 top-1 bg-white w-6 h-6 rounded-full transition-transform ${editMode ? 'transform translate-x-6 bg-yellow-400' : ''}`}></div>
                </div>
            </label>
        </div>

        <GameBoard
          categories={gameData}
          answeredQuestions={answeredQuestions}
          onQuestionSelect={handleQuestionSelect}
          editMode={editMode}
        />
        <button onClick={resetGame} className="mt-8 px-6 py-3 bg-red-700 hover:bg-red-800 text-white font-bold rounded-lg shadow-md transition-transform hover:scale-105">
            Réinitialiser la partie
        </button>
      </main>

      {activeQuestion && (
        <QuestionModal
          question={activeQuestion}
          teams={teams}
          onClose={handleCloseModal}
          updateScore={updateScore}
          gamePhase={gamePhase}
          setGamePhase={setGamePhase}
          firstResponder={firstResponder}
          setFirstResponder={setFirstResponder}
        />
      )}
      
      {editingQuestion && (
        <EditQuestionModal
          question={gameData[editingQuestion.categoryIndex].questions[editingQuestion.questionIndex]}
          onClose={() => setEditingQuestion(null)}
          onSave={(updatedQuestion) => handleUpdateQuestion(updatedQuestion, editingQuestion.categoryIndex, editingQuestion.questionIndex)}
        />
      )}
    </div>
  );
}

export default App;