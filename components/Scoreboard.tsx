import React, { useState, KeyboardEvent } from 'react';
import { Team } from '../types.ts';

interface ScoreboardProps {
  teams: Team[];
  currentTurn: number;
  onTeamNameChange: (teamIndex: number, newName: string) => void;
}

const Scoreboard: React.FC<ScoreboardProps> = ({ teams, currentTurn, onTeamNameChange }) => {
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editingName, setEditingName] = useState('');

  const handleNameClick = (index: number, currentName: string) => {
    setEditingIndex(index);
    setEditingName(currentName);
  };

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setEditingName(e.target.value);
  };

  const handleNameSave = (index: number) => {
    if (editingName.trim()) {
      onTeamNameChange(index, editingName.trim());
    }
    setEditingIndex(null);
  };
  
  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>, index: number) => {
    if (e.key === 'Enter') {
      handleNameSave(index);
    } else if (e.key === 'Escape') {
      setEditingIndex(null);
    }
  }

  return (
    <div className="flex justify-center gap-8 my-6">
      {teams.map((team, index) => (
        <div
          key={index}
          className={`p-6 rounded-lg shadow-lg text-center w-64 transition-all duration-300 ${
            index === currentTurn ? 'bg-yellow-500 scale-105' : 'bg-gray-800'
          }`}
        >
          {editingIndex === index ? (
            <input
              type="text"
              value={editingName}
              onChange={handleNameChange}
              onBlur={() => handleNameSave(index)}
              onKeyDown={(e) => handleKeyDown(e, index)}
              autoFocus
              className="text-2xl font-bold mb-2 bg-gray-700 text-white text-center rounded-md w-full"
            />
          ) : (
            <h2 
              onClick={() => handleNameClick(index, team.name)}
              className={`text-2xl font-bold mb-2 cursor-pointer ${index === currentTurn ? 'text-gray-900' : 'text-yellow-400'}`}
              title="Cliquez pour renommer"
            >
              {team.name}
            </h2>
          )}
          <p className={`text-5xl font-mono font-extrabold ${index === currentTurn ? 'text-white' : 'text-gray-200'}`}>
            ${team.score}
          </p>
        </div>
      ))}
    </div>
  );
};

export default Scoreboard;