import React, { useMemo } from 'react';
import { Course } from '../models/Domain';
import CourseCard from './CourseCard';
import { TrendingUp, Calendar, BookOpen, Code2, Sun, Moon } from 'lucide-react';

interface Props {
  courses: Course[];
  onCourseClick: (course: Course) => void;
  onCreateCourse: () => void;
  onViewCode: () => void;
}

const DashboardView: React.FC<Props> = ({ courses, onCourseClick, onCreateCourse, onViewCode }) => {
  
  const stats = useMemo(() => {
    let totalSum = 0;
    let totalCoursesWithGrades = 0;
    const allUpcomingExams: { courseName: string; gradeName: string; date: string; weight: number }[] = [];

    courses.forEach(course => {
        const avg = course.calculateAverage();

        if (avg > 0) {
            totalSum += avg;
            totalCoursesWithGrades++;
        }

        const today = new Date().toISOString().split('T')[0];
        course.grades.forEach(g => {
            if (g.dateStr >= today) {
                allUpcomingExams.push({
                    courseName: course.name,
                    gradeName: g.name,
                    date: g.dateStr,
                    weight: g.weight
                });
            }
        });
    });

    const globalAverage = totalCoursesWithGrades > 0 ? totalSum / totalCoursesWithGrades : 0;
    allUpcomingExams.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    return { globalAverage, upcomingExams: allUpcomingExams.slice(0, 3) };
  }, [courses]);

  // Saludo dinámico
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return { text: 'Buenos días', icon: <Sun className="text-yellow-400" /> };
    if (hour < 20) return { text: 'Buenas tardes', icon: <Sun className="text-orange-400" /> };
    return { text: 'Buenas noches', icon: <Moon className="text-indigo-300" /> };
  };

  const greeting = getGreeting();

  return (
    <div className="p-5 pb-24 space-y-6">
      
      {/* Top Navigation */}
      <div className="flex justify-between items-center">
        <div>
          <p className="text-gray-500 text-sm font-medium flex items-center gap-2">
            {greeting.icon} {greeting.text}
          </p>
          <h1 className="text-2xl font-bold text-gray-800 tracking-tight">Estudiante</h1>
        </div>
        <button 
            onClick={onViewCode}
            className="flex items-center gap-2 bg-white/80 border border-white backdrop-blur shadow-sm px-3 py-1.5 rounded-full text-xs font-bold text-gray-700 hover:bg-gray-50 transition-all active:scale-95"
        >
            <Code2 size={14} className="text-secondary" />
            <span className="bg-clip-text text-transparent bg-gradient-to-r from-indigo-500 to-pink-500">
              KMP / Android
            </span>
        </button>
      </div>

      {/* Global Stats Card - Glassmorphism Premium */}
      <div className="relative group">
        <div className="absolute -inset-0.5 bg-gradient-to-r from-pink-500 to-indigo-500 rounded-2xl blur opacity-30 group-hover:opacity-60 transition duration-1000 group-hover:duration-200"></div>
        <div className="relative bg-white/10 backdrop-blur-xl border border-white/40 rounded-2xl p-6 text-gray-800 shadow-xl overflow-hidden">
            {/* Background Gradients within Card */}
            <div className="absolute top-0 right-0 -mt-8 -mr-8 w-40 h-40 bg-purple-500 rounded-full mix-blend-overlay filter blur-3xl opacity-20"></div>
            <div className="absolute bottom-0 left-0 -mb-8 -ml-8 w-40 h-40 bg-pink-500 rounded-full mix-blend-overlay filter blur-3xl opacity-20"></div>

            <div className="relative z-10 flex justify-between items-end">
                <div>
                    <p className="text-gray-600 text-xs font-bold uppercase tracking-widest mb-1 flex items-center gap-1">
                      <TrendingUp size={14} className="text-gray-500" />
                      PGA Global
                    </p>
                    <div className="flex items-baseline gap-2">
                      <h2 className="text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-pink-600">
                        {stats.globalAverage > 0 ? stats.globalAverage.toFixed(1) : '-.-'}
                      </h2>
                      <span className="text-sm font-medium text-gray-500 mb-2">/ 7.0</span>
                    </div>
                </div>
                
                {courses.length > 0 && (
                  <div className="flex flex-col items-end">
                     <span className="text-xs font-semibold text-gray-500 bg-white/50 px-3 py-1 rounded-full border border-white/20">
                       {courses.length} Cursos Activos
                     </span>
                  </div>
                )}
            </div>
        </div>
      </div>

      {/* Upcoming Exams Section */}
      {stats.upcomingExams.length > 0 && (
          <div className="animate-slide-up" style={{ animationDelay: '0.1s' }}>
            <h3 className="text-gray-800 font-bold mb-3 flex items-center gap-2 text-sm uppercase tracking-wide opacity-80 pl-1">
                <Calendar size={16} className="text-secondary" />
                Próximos Eventos
            </h3>
            <div className="flex gap-3 overflow-x-auto no-scrollbar pb-4 pl-1">
                {stats.upcomingExams.map((exam, i) => (
                    <div key={i} className="min-w-[210px] bg-white p-4 rounded-2xl border border-gray-100 shadow-[0_4px_20px_-10px_rgba(0,0,0,0.1)] flex flex-col justify-between hover:scale-[1.02] transition-transform">
                        <div>
                            <div className="flex justify-between items-start mb-2">
                                <span className={`text-[10px] font-extrabold uppercase px-2 py-1 rounded-lg ${
                                    i === 0 ? 'bg-red-50 text-red-500' : 'bg-indigo-50 text-indigo-500'
                                }`}>
                                    {new Date(exam.date).toLocaleDateString('es-CL', { day: 'numeric', month: 'short' })}
                                </span>
                                <span className="text-[10px] font-bold text-gray-400 bg-gray-50 px-2 py-1 rounded-full">{exam.weight}%</span>
                            </div>
                            <h4 className="font-bold text-gray-800 text-sm truncate">{exam.gradeName}</h4>
                            <p className="text-xs text-gray-500 truncate mt-0.5">{exam.courseName}</p>
                        </div>
                    </div>
                ))}
            </div>
          </div>
      )}

      {/* Course List */}
      <div className="animate-slide-up" style={{ animationDelay: '0.2s' }}>
        <div className="flex justify-between items-end mb-4 px-1">
            <h3 className="text-gray-800 font-bold flex items-center gap-2 text-sm uppercase tracking-wide opacity-80">
                <BookOpen size={16} className="text-primary" />
                Mis Asignaturas
            </h3>
        </div>

        {courses.length === 0 ? (
            <div onClick={onCreateCourse} className="cursor-pointer border-2 border-dashed border-indigo-200 rounded-3xl p-8 flex flex-col items-center justify-center text-center bg-indigo-50/30 hover:bg-indigo-50 transition-colors group">
                <div className="bg-white p-4 rounded-full shadow-sm mb-4 group-hover:scale-110 transition-transform duration-300">
                    <BookOpen size={32} className="text-indigo-400" />
                </div>
                <h4 className="text-lg font-bold text-gray-700">Comienza tu viaje</h4>
                <p className="text-sm text-gray-500 mt-1">Agrega tu primer curso para empezar</p>
            </div>
        ) : (
            <div className="space-y-4">
              {courses.map((course, index) => (
                  <div key={course.id} className="animate-slide-up" style={{ animationDelay: `${0.1 + (index * 0.05)}s` }}>
                    <CourseCard 
                        course={course} 
                        onClick={() => onCourseClick(course)} 
                    />
                  </div>
              ))}
            </div>
        )}
      </div>
      
      {/* Spacer for FAB */}
      <div className="h-16"></div>
    </div>
  );
};

export default DashboardView;