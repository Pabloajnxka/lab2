import React, { useState, useRef } from 'react';
import { Camera, X, Loader2, Calendar, FileText, Upload } from 'lucide-react';
import { analyzeGradeImage, analyzeScheduleImage, fileToGenerativePart } from '../services/geminiService';
import { Grade, ClassSchedule } from '../types';

interface Props {
  onClose: () => void;
  onSaveGrades: (courseName: string, grades: Partial<Grade>[]) => void;
  onSaveSchedule: (scheduleData: { courseName: string, day: number, start: string, end: string, room: string }[]) => void;
}

type ScanMode = 'grades' | 'schedule';

const ScannerModal: React.FC<Props> = ({ onClose, onSaveGrades, onSaveSchedule }) => {
  const [mode, setMode] = useState<ScanMode>('grades');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      
      try {
        setIsAnalyzing(true);
        const fileData = await fileToGenerativePart(file);

        if (mode === 'grades') {
          const result = await analyzeGradeImage(fileData);
          const newGrades = result.grades.map(g => ({
            name: g.name,
            value: g.value,
            weight: g.weight,
            date: new Date().toISOString().split('T')[0]
          }));
          onSaveGrades(result.courseName, newGrades);
        } else {
          const result = await analyzeScheduleImage(fileData);
          // result is already normalized: { courseName, day, start, end, room }[]
          onSaveSchedule(result);
        }
      } catch (error) {
        console.error(error);
        alert("No se pudo procesar el archivo. Asegúrate de que sea legible.");
        setIsAnalyzing(false);
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/90 flex flex-col items-center justify-center p-4">
      <button onClick={onClose} className="absolute top-4 right-4 text-white p-2">
        <X size={32} />
      </button>

      <div className="w-full max-w-md bg-white rounded-2xl overflow-hidden p-6 text-center">
        <h2 className="text-xl font-bold mb-6">Scanner IA</h2>
        
        {/* Mode Toggle */}
        <div className="flex bg-gray-100 p-1 rounded-xl mb-6">
          <button 
            onClick={() => setMode('grades')}
            className={`flex-1 py-2 text-sm font-bold rounded-lg flex items-center justify-center gap-2 transition-all ${mode === 'grades' ? 'bg-white shadow text-primary' : 'text-gray-500'}`}
          >
            <FileText size={16} />
            Notas
          </button>
          <button 
            onClick={() => setMode('schedule')}
            className={`flex-1 py-2 text-sm font-bold rounded-lg flex items-center justify-center gap-2 transition-all ${mode === 'schedule' ? 'bg-white shadow text-primary' : 'text-gray-500'}`}
          >
            <Calendar size={16} />
            Horario
          </button>
        </div>

        {isAnalyzing ? (
          <div className="flex flex-col items-center justify-center py-10">
            <Loader2 className="animate-spin text-primary mb-4" size={48} />
            <p className="font-medium text-gray-700">Analizando archivo...</p>
            <p className="text-xs text-gray-400 mt-2">
              {mode === 'grades' ? 'Extrayendo info académica...' : 'Detectando clases y horarios...'}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-gray-500 mb-6 text-sm">
              {mode === 'grades' 
                ? 'Sube una foto o captura de tu portal de notas.' 
                : 'Sube una foto, captura o PDF de tu horario.'}
            </p>

            <button 
              onClick={() => fileInputRef.current?.click()}
              className="w-full py-4 bg-primary text-white rounded-xl font-bold flex items-center justify-center gap-2 active:scale-95 transition-transform shadow-lg hover:bg-indigo-700"
            >
              <Upload size={24} />
              Seleccionar Archivo / Foto
            </button>
            <input 
              type="file" 
              accept="image/*,application/pdf" 
              className="hidden" 
              ref={fileInputRef}
              onChange={handleFileChange}
            />
          </div>
        )}
      </div>
    </div>
  );
};

export default ScannerModal;