import React from 'react';
import { Course } from '../models/Domain';
import { ChevronRight, TrendingUp } from 'lucide-react';
import { CHILEAN_SCALE } from '../types';

interface Props {
  course: Course;
  onClick: () => void;
}

// Genera un color consistente basado en el string del nombre
const getCourseColor = (name: string) => {
  const colors = [
    'bg-blue-500', 'bg-indigo-500', 'bg-purple-500', 'bg-pink-500', 
    'bg-rose-500', 'bg-orange-500', 'bg-amber-500', 'bg-emerald-500', 
    'bg-teal-500', 'bg-cyan-500'
  ];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return colors[Math.abs(hash) % colors.length];
};

const CourseCard: React.FC<Props> = ({ course, onClick }) => {
  const currentAvg = course.calculateAverage();
  const totalWeight = course.getProgress();
  const colorClass = getCourseColor(course.name);

  const getStatusColor = (avg: number) => {
    if (avg === 0) return 'text-gray-300';
    if (avg >= CHILEAN_SCALE.PASS) return 'text-emerald-500';
    return 'text-rose-500';
  };

  return (
    <div 
      onClick={onClick}
      className="group relative bg-white rounded-2xl p-4 pl-5 shadow-[0_2px_15px_-3px_rgba(0,0,0,0.07),0_10px_20px_-2px_rgba(0,0,0,0.04)] hover:shadow-lg transition-all active:scale-[0.98] cursor-pointer overflow-hidden border border-gray-50"
    >
      {/* Colored Side Bar */}
      <div className={`absolute left-0 top-0 bottom-0 w-1.5 ${colorClass}`}></div>
      
      <div className="flex justify-between items-start mb-3">
        <h3 className="font-bold text-lg text-gray-800 leading-tight pr-4">{course.name}</h3>
        <div className="bg-gray-50 p-1.5 rounded-full text-gray-400 group-hover:bg-indigo-50 group-hover:text-indigo-500 transition-colors">
            <ChevronRight size={18} />
        </div>
      </div>

      <div className="flex items-end justify-between">
        <div className="flex flex-col">
          <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-0.5">Promedio</span>
          <div className="flex items-baseline gap-1">
            <span className={`text-3xl font-black tracking-tight ${getStatusColor(currentAvg)}`}>
              {currentAvg > 0 ? currentAvg.toFixed(1) : '-.-'}
            </span>
          </div>
        </div>

        <div className="flex flex-col items-end w-1/2">
          <div className="flex items-center gap-1 mb-1.5">
             <span className="text-xs font-medium text-gray-500">{totalWeight}% Completado</span>
             <TrendingUp size={12} className="text-gray-400" />
          </div>
          
          {/* Custom Striped Progress Bar */}
          <div className="w-full bg-gray-100 rounded-full h-2 relative overflow-hidden">
             <div 
                className={`absolute top-0 left-0 h-full rounded-full transition-all duration-700 ease-out ${colorClass}`}
                style={{ width: `${Math.min(totalWeight, 100)}%` }}
             >
                <div className="absolute inset-0 bg-white/20 w-full h-full" style={{ backgroundImage: 'linear-gradient(45deg,rgba(255,255,255,.15) 25%,transparent 25%,transparent 50%,rgba(255,255,255,.15) 50%,rgba(255,255,255,.15) 75%,transparent 75%,transparent)', backgroundSize: '1rem 1rem' }}></div>
             </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CourseCard;