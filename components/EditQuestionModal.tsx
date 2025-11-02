import React, { useState, ChangeEvent } from 'react';
import { Question, Media } from '../types.ts';

interface EditQuestionModalProps {
  question: Question;
  onSave: (updatedQuestion: Question) => void;
  onClose: () => void;
}

const EditQuestionModal: React.FC<EditQuestionModalProps> = ({ question, onSave, onClose }) => {
  const [formData, setFormData] = useState<Question>(question);

  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: name === 'points' ? Number(value) : value }));
  };

  const handleMediaUrlChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { value } = e.target;
    setFormData(prev => ({
      ...prev,
      media: { ...prev.media, url: value } as Media,
    }));
  };
  
  const handleMediaTypeChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { value } = e.target;
    setFormData(prev => ({
      ...prev,
      media: { ...prev.media, type: value as 'image' | 'video' } as Media,
    }));
  };
  
  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const fileUrl = event.target?.result as string;
        const fileType = file.type.startsWith('image/') ? 'image' : 'video';
        setFormData(prev => ({
          ...prev,
          media: { url: fileUrl, type: fileType },
        }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSave = () => {
    onSave(formData);
  };
  
  const removeMedia = () => {
      setFormData(prev => {
          const { media, ...rest } = prev;
          return rest;
      });
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center p-4 z-50">
      <div className="bg-gray-800 text-white p-6 rounded-lg shadow-2xl w-full max-w-2xl max-h-full overflow-y-auto">
        <h2 className="text-2xl font-bold mb-4 text-yellow-400">Éditer la question</h2>
        
        <div className="space-y-4">
          <div>
            <label htmlFor="question" className="block text-sm font-medium text-gray-300">Question</label>
            <textarea id="question" name="question" value={formData.question} onChange={handleChange} rows={3} className="mt-1 block w-full bg-gray-700 border border-gray-600 rounded-md shadow-sm p-2" />
          </div>
          <div>
            <label htmlFor="answer" className="block text-sm font-medium text-gray-300">Réponse</label>
            <input type="text" id="answer" name="answer" value={formData.answer} onChange={handleChange} className="mt-1 block w-full bg-gray-700 border border-gray-600 rounded-md shadow-sm p-2" />
          </div>
          <div>
            <label htmlFor="points" className="block text-sm font-medium text-gray-300">Points</label>
            <input type="number" id="points" name="points" value={formData.points} onChange={handleChange} className="mt-1 block w-full bg-gray-700 border border-gray-600 rounded-md shadow-sm p-2" />
          </div>
          
          <div className="border-t border-gray-700 pt-4">
            <h3 className="text-lg font-semibold mb-2">Média</h3>
            <div className="p-4 bg-gray-700 rounded-md space-y-3">
                <div>
                    <label htmlFor="mediaUrl" className="block text-sm font-medium text-gray-300">URL du média</label>
                    <input type="text" id="mediaUrl" value={formData.media?.url || ''} onChange={handleMediaUrlChange} placeholder="https://..." className="mt-1 block w-full bg-gray-600 border border-gray-500 rounded-md shadow-sm p-2" />
                </div>
                <div className="flex items-center gap-4">
                    <label className="text-sm font-medium text-gray-300">Type:</label>
                    <label><input type="radio" name="mediaType" value="image" checked={formData.media?.type === 'image'} onChange={handleMediaTypeChange} className="mr-1" /> Image</label>
                    <label><input type="radio" name="mediaType" value="video" checked={formData.media?.type === 'video'} onChange={handleMediaTypeChange} className="mr-1" /> Vidéo</label>
                </div>
                 <div>
                    <label htmlFor="mediaFile" className="block text-sm font-medium text-gray-300">Ou téléverser un fichier</label>
                    <input type="file" id="mediaFile" onChange={handleFileChange} accept="image/*,video/*" className="mt-1 block w-full text-sm text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-600 file:text-white hover:file:bg-blue-700"/>
                </div>
                {formData.media && (
                    <button onClick={removeMedia} className="px-3 py-1 bg-red-600 text-white text-sm rounded-md hover:bg-red-700">Supprimer le média</button>
                )}
            </div>
          </div>
        </div>

        <div className="mt-6 flex justify-end gap-4">
          <button onClick={onClose} className="px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white font-semibold rounded-lg">
            Annuler
          </button>
          <button onClick={handleSave} className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg">
            Enregistrer
          </button>
        </div>
      </div>
    </div>
  );
};

export default EditQuestionModal;