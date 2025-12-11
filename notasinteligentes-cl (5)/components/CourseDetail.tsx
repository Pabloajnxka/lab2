import React, { useState, useMemo } from 'react';
import { Course, Grade, ScheduleItem, AttendanceStatus } from '../models/Domain';
import { CHILEAN_SCALE, DAYS_OF_WEEK } from '../types';
import { ArrowLeft, Plus, Trash2, Edit2, Calculator, Clock, MapPin, X, Target, TrendingUp } from 'lucide-react';
import AttendanceTracker from './AttendanceTracker';

interface Props {
  course: Course;
  onBack: () => void;
  onUpdate: (c: Course) => void;
  onDelete: (id: string) => void;
}

const CourseDetail: React.FC<Props> = ({ course, onBack, onUpdate, onDelete }) => {
  const [activeTab, setActiveTab] = useState<'grades' | 'simulator' | 'attendance' | 'settings'>('grades');
  const [editingGradeId, setEditingGradeId] = useState<string | null>(null);
  const [isAddingGrade, setIsAddingGrade] = useState(false);

  const stats = {
    currentAvg: course.calculateAverage(),
    totalWeight: course.getProgress(),
    remainingWeight: 100 - course.getProgress(),
    neededForPass: course.getNeededForApproval()
  };

  const handleSaveGrade = (gradeData: {name: string, value: number, weight: number, date: string}) => {
    if (editingGradeId) {
       course.removeGrade(editingGradeId);
       const updatedGrade = new Grade(editingGradeId, gradeData.name, gradeData.value, gradeData.weight, gradeData.date);
       course.addGrade(updatedGrade);
    } else {
       const newGrade = new Grade(Math.random().toString(36).substr(2,9), gradeData.name, gradeData.value, gradeData.weight, gradeData.date);
       course.addGrade(newGrade);
    }
    onUpdate(course);
    setEditingGradeId(null);
    setIsAddingGrade(false);
  };

  const deleteGrade = (id: string) => {
    if(confirm('¿Eliminar nota?')) {
        course.removeGrade(id);
        onUpdate(course);
    }
  };

  const addScheduleItem = () => {
    const newItem = new ScheduleItem(Math.random().toString(36).substr(2,9), 1, '08:30', '10:00', '');
    course.addSchedule(newItem);
    onUpdate(course);
  };

  const removeScheduleItem = (id: string) => {
    const dto = course.toDTO();
    dto.schedule = dto.schedule.filter(s => s.id !== id);
    const updated = Course.fromDTO(dto);
    onUpdate(updated);
  };

  const updateScheduleItem = (id: string, field: keyof ScheduleItem, value: any) => {
    const dto = course.toDTO();
    const idx = dto.schedule.findIndex(s => s.id === id);
    if (idx !== -1) {
        dto.schedule[idx] = { ...dto.schedule[idx], [field === 'dayOfWeek' ? 'day' : field === 'startTime' ? 'start' : field === 'endTime' ? 'end' : 'room']: value };
        onUpdate(Course.fromDTO(dto));
    }
  };

  const SimulatorTab = () => {
    const [simGrades, setSimGrades] = useState<{value: number, weight: number}[]>([]);
    const [simValue, setSimValue] = useState(4.0);
    const [simWeight, setSimWeight] = useState(stats.remainingWeight > 0 ? stats.remainingWeight : 20);

    const addSimGrade = () => {
        setSimGrades([...simGrades, { value: simValue, weight: simWeight }]);
    };

    const removeSimGrade = (idx: number) => {
        setSimGrades(simGrades.filter((_, i) => i !== idx));
    };

    const simulatedStats = useMemo(() => {
        const tempCourse = Course.fromDTO(course.toDTO());
        simGrades.forEach(g => {
            tempCourse.addGrade(new Grade('temp', 'Simulada', g.value, g.weight, '2025-01-01'));
        });
        
        return { 
            finalAvg: tempCourse.calculateAverage(), 
            totalWeight: tempCourse.getProgress() 
        };
    }, [simGrades, course]);

    return (
        <div className="space-y-6 animate-fade-in">
             <div className="bg-gradient-to-br from-gray-900 to-gray-800 text-white p-6 rounded-2xl shadow-xl text-center relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500 rounded-full mix-blend-overlay filter blur-2xl opacity-20"></div>
                
                <p className="text-gray-400 text-xs font-bold uppercase tracking-widest mb-2">Promedio Simulado</p>
                <div className="text-6xl font-black mb-3 flex items-center justify-center gap-2">
                    <span className={simulatedStats.finalAvg >= 4 ? 'text-emerald-400' : 'text-rose-400'}>
                        {simulatedStats.finalAvg.toFixed(1)}
                    </span>
                    {simulatedStats.finalAvg > stats.currentAvg && <TrendingUp size={28} className="text-emerald-500 animate-pulse" />}
                </div>
                <div className="w-full bg-gray-700 h-2 rounded-full mt-2 overflow-hidden">
                    <div className="bg-gradient-to-r from-blue-400 to-indigo-500 h-2 rounded-full transition-all duration-500" style={{ width: `${Math.min(simulatedStats.totalWeight, 100)}%` }}></div>
                </div>
                <p className="text-xs text-gray-500 mt-2 font-medium">Avance Total: {simulatedStats.totalWeight}%</p>
             </div>

             <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm">
                 <h3 className="font-bold text-gray-700 mb-5 flex items-center gap-2 text-sm uppercase">
                    <Calculator size={18} className="text-primary" />
                    Agregar Hipótesis
                 </h3>
                 
                 <div className="space-y-6">
                    <div>
                        <div className="flex justify-between mb-2">
                            <label className="text-xs text-gray-500 font-bold uppercase">Nota Esperada</label>
                            <span className="text-xl font-black text-primary">{simValue.toFixed(1)}</span>
                        </div>
                        <input 
                            type="range" min="1.0" max="7.0" step="0.1"
                            value={simValue}
                            onChange={(e) => setSimValue(parseFloat(e.target.value))}
                            className="w-full h-3 bg-gray-200 rounded-full appearance-none cursor-pointer accent-primary"
                        />
                    </div>
                    <div>
                         <div className="flex justify-between mb-2">
                            <label className="text-xs text-gray-500 font-bold uppercase">Ponderación</label>
                            <span className="text-xl font-black text-gray-700">{simWeight}%</span>
                        </div>
                        <input 
                            type="range" min="5" max="100" step="5"
                            value={simWeight}
                            onChange={(e) => setSimWeight(parseFloat(e.target.value))}
                            className="w-full h-3 bg-gray-200 rounded-full appearance-none cursor-pointer accent-gray-500"
                        />
                    </div>
                    <button 
                        onClick={addSimGrade}
                        className="w-full py-4 bg-primary text-white rounded-2xl font-bold shadow-lg shadow-indigo-200 active:scale-95 transition-transform"
                    >
                        Agregar al Cálculo
                    </button>
                 </div>
             </div>

             {simGrades.length > 0 && (
                 <div className="space-y-2">
                     <p className="text-xs font-bold text-gray-400 ml-1 uppercase">Notas Hipotéticas</p>
                     {simGrades.map((g, i) => (
                         <div key={i} className="flex justify-between items-center bg-white p-3 px-4 rounded-xl border border-gray-100 shadow-sm animate-slide-up">
                             <div className="flex items-center gap-3">
                                <span className="font-bold text-gray-800 text-xl">{g.value.toFixed(1)}</span>
                                <span className="text-xs bg-indigo-50 text-indigo-600 font-bold px-2 py-1 rounded-md">{g.weight}% Pond.</span>
                             </div>
                             <button onClick={() => removeSimGrade(i)} className="text-gray-300 hover:text-danger bg-gray-50 p-2 rounded-full transition-colors">
                                 <X size={16} />
                             </button>
                         </div>
                     ))}
                 </div>
             )}
        </div>
    );
  }

  const GradeForm = () => {
    const editGrade = editingGradeId ? course.grades.find(g => g.id === editingGradeId) : null;
    const initial = editGrade 
        ? { name: editGrade.name, value: editGrade.value, weight: editGrade.weight, date: editGrade.dateStr }
        : { name: '', value: 1.0, weight: 0, date: new Date().toISOString().split('T')[0] };
        
    const [formState, setFormState] = useState(initial);

    return (
      <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center">
        <div className="bg-white w-full max-w-md p-6 rounded-t-3xl sm:rounded-3xl animate-slide-up shadow-2xl">
          <div className="w-12 h-1.5 bg-gray-200 rounded-full mx-auto mb-6"></div>
          <h3 className="text-2xl font-bold mb-6 text-gray-800">{editingGradeId ? 'Editar Nota' : 'Nueva Nota'}</h3>
          
          <div className="space-y-5">
            <div>
              <label className="block text-xs font-bold text-gray-400 uppercase mb-1">Nombre Evaluación</label>
              <input 
                type="text" 
                value={formState.name}
                onChange={e => setFormState({...formState, name: e.target.value})}
                className="w-full bg-gray-50 rounded-xl px-4 py-3 font-medium text-gray-800 focus:outline-none focus:ring-2 focus:ring-primary/20"
                placeholder="Ej. Prueba 1"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase mb-1">Nota (1.0 - 7.0)</label>
                <input 
                  type="number" 
                  step="0.1"
                  min="1" max="7"
                  value={formState.value}
                  onChange={e => setFormState({...formState, value: parseFloat(e.target.value)})}
                  className="w-full bg-gray-50 rounded-xl px-4 py-3 text-2xl font-bold text-gray-800 focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase mb-1">Ponderación (%)</label>
                <input 
                  type="number" 
                  value={formState.weight}
                  onChange={e => setFormState({...formState, weight: parseFloat(e.target.value)})}
                  className="w-full bg-gray-50 rounded-xl px-4 py-3 text-2xl font-bold text-gray-800 focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-400 uppercase mb-1">Fecha</label>
              <input 
                type="date"
                value={formState.date}
                onChange={e => setFormState({...formState, date: e.target.value})}
                className="w-full bg-gray-50 rounded-xl px-4 py-3 font-medium text-gray-800 focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
          </div>

          <div className="flex gap-3 mt-8">
             <button onClick={() => { setEditingGradeId(null); setIsAddingGrade(false); }} className="flex-1 py-3.5 bg-gray-100 rounded-2xl font-bold text-gray-600 hover:bg-gray-200 transition-colors">Cancelar</button>
             <button onClick={() => handleSaveGrade(formState)} className="flex-1 py-3.5 bg-primary text-white rounded-2xl font-bold shadow-lg shadow-indigo-200">Guardar</button>
          </div>
        </div>
      </div>
    );
  };

  const SettingsTab = () => (
    <div className="space-y-6">
      <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm">
        <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2 text-sm uppercase">
          <Clock size={18} className="text-primary" />
          Horario de Clases
        </h3>
        
        <div className="space-y-3">
          {course.schedule.map(item => (
            <div key={item.id} className="flex flex-col gap-2 p-3 bg-gray-50 rounded-xl border border-gray-100 relative group">
              <button 
                onClick={() => removeScheduleItem(item.id)}
                className="absolute top-2 right-2 text-gray-300 hover:text-danger bg-white p-1 rounded-full shadow-sm"
              >
                <X size={14} />
              </button>
              
              <div className="grid grid-cols-2 gap-2">
                <select 
                  value={item.dayOfWeek}
                  onChange={(e) => updateScheduleItem(item.id, 'dayOfWeek', parseInt(e.target.value))}
                  className="bg-white border-0 ring-1 ring-gray-200 text-sm font-medium rounded-lg p-2 w-full focus:ring-primary"
                >
                  {DAYS_OF_WEEK.map((day, idx) => (
                    idx > 0 && <option key={idx} value={idx}>{day}</option>
                  ))}
                </select>
                <input 
                  type="text" 
                  placeholder="Sala / Aula"
                  value={item.room || ''}
                  onChange={(e) => updateScheduleItem(item.id, 'room', e.target.value)}
                  className="bg-white border-0 ring-1 ring-gray-200 text-sm font-medium rounded-lg p-2 w-full focus:ring-primary"
                />
              </div>
              <div className="flex items-center gap-2">
                <input 
                  type="time" 
                  value={item.startTime}
                  onChange={(e) => updateScheduleItem(item.id, 'startTime', e.target.value)}
                  className="bg-white border-0 ring-1 ring-gray-200 text-sm font-medium rounded-lg p-2 flex-1 focus:ring-primary"
                />
                <span className="text-gray-300 font-bold">-</span>
                <input 
                  type="time" 
                  value={item.endTime}
                  onChange={(e) => updateScheduleItem(item.id, 'endTime', e.target.value)}
                  className="bg-white border-0 ring-1 ring-gray-200 text-sm font-medium rounded-lg p-2 flex-1 focus:ring-primary"
                />
              </div>
            </div>
          ))}
          
          <button 
            onClick={addScheduleItem}
            className="w-full py-3 bg-indigo-50 text-indigo-600 rounded-xl text-sm font-bold hover:bg-indigo-100 transition-colors border border-indigo-100"
          >
            + Agregar Bloque Horario
          </button>
        </div>
      </div>

       <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm">
          <h3 className="font-bold text-gray-800 mb-2 text-sm uppercase">Zona de Peligro</h3>
          <p className="text-xs text-gray-500 mb-4">Esta acción borrará todas las notas y asistencia asociadas.</p>
          <button 
            onClick={() => confirm('¿Seguro que quieres eliminar este curso?') && onDelete(course.id)} 
            className="w-full py-3.5 bg-red-50 text-danger rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-red-100 transition-colors"
          >
            <Trash2 size={18} />
            Eliminar Curso
          </button>
       </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      {/* Glass Header */}
      <div className="bg-white/80 backdrop-blur-md sticky top-0 z-30 shadow-sm px-4 py-3 flex items-center justify-between">
        <button onClick={onBack} className="p-2 -ml-2 text-gray-600 hover:bg-gray-100 rounded-full transition-colors">
          <ArrowLeft size={22} />
        </button>
        <h1 className="font-bold text-lg truncate flex-1 text-center text-gray-800">{course.name}</h1>
        <div className="w-8"></div>
      </div>

      {/* Tabs - Pill Style */}
      <div className="bg-white/80 backdrop-blur-md sticky top-[60px] z-20 overflow-x-auto no-scrollbar pb-2">
        <div className="flex px-4 gap-2 min-w-max">
          {[
            { id: 'grades', label: 'Notas' },
            { id: 'simulator', label: 'Simulador' },
            { id: 'attendance', label: 'Asistencia' },
            { id: 'settings', label: 'Ajustes' }
          ].map(tab => (
            <button 
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)} 
              className={`py-2 px-4 text-xs font-bold rounded-full transition-all whitespace-nowrap ${
                activeTab === tab.id 
                    ? 'bg-gray-900 text-white shadow-md' 
                    : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="p-4">
        {activeTab === 'grades' && (
          <div className="animate-fade-in">
             {/* Stats Cards */}
            <div className="grid grid-cols-2 gap-3 mb-4">
              <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex flex-col items-center justify-center relative overflow-hidden">
                  <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-400 to-indigo-500"></div>
                  <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Promedio</span>
                  <span className={`text-4xl font-black mt-1 tracking-tight ${stats.currentAvg >= 4 ? 'text-emerald-500' : 'text-rose-500'}`}>
                    {stats.currentAvg.toFixed(1)}
                  </span>
              </div>
              <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex flex-col items-center justify-center relative overflow-hidden">
                  <div className="absolute top-0 left-0 w-full h-1 bg-gray-200">
                     <div className="h-full bg-gray-800" style={{ width: `${stats.totalWeight}%` }}></div>
                  </div>
                  <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Avance</span>
                  <div className="flex items-baseline gap-1 mt-1">
                    <span className="text-4xl font-black text-gray-800">{stats.totalWeight}</span>
                    <span className="text-xs font-bold text-gray-300">%</span>
                  </div>
              </div>
            </div>

            {/* Needed Card */}
            {stats.remainingWeight > 0 && (
              <div className="mb-5 bg-gradient-to-r from-indigo-500 to-purple-600 text-white p-5 rounded-2xl shadow-lg flex items-center gap-4 relative overflow-hidden">
                  <div className="absolute -right-4 -top-4 w-24 h-24 bg-white/10 rounded-full blur-xl"></div>
                  <div className="bg-white/20 p-3 rounded-xl backdrop-blur-sm">
                    <Target size={24} className="text-white" />
                  </div>
                  <div className="relative z-10">
                    <p className="text-xs font-medium text-indigo-100 leading-tight mb-1">Nota requerida en el {stats.remainingWeight}% restante:</p>
                    <span className="text-3xl font-black">
                      {stats.neededForPass > 7 ? '+7.0' : stats.neededForPass <= 0 ? '✓' : stats.neededForPass.toFixed(1)}
                    </span>
                    {stats.neededForPass > 7 && <span className="text-xs ml-2 bg-rose-500 text-white px-2 py-0.5 rounded">Difícil</span>}
                  </div>
              </div>
            )}

            <div className="space-y-3">
              {course.grades.sort((a,b) => new Date(a.dateStr).getTime() - new Date(b.dateStr).getTime()).map((grade, idx) => (
                <div key={grade.id} className="animate-slide-up bg-white p-4 rounded-2xl border border-gray-100 shadow-sm flex justify-between items-center" style={{ animationDelay: `${idx * 0.05}s` }}>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className="font-bold text-gray-800 text-sm">{grade.name}</h4>
                      <span className="text-[10px] font-bold bg-indigo-50 text-indigo-600 px-2 py-0.5 rounded-md">{grade.weight}%</span>
                    </div>
                    <span className="text-xs text-gray-400 font-medium">{new Date(grade.dateStr).toLocaleDateString()}</span>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className={`text-2xl font-black ${grade.value >= 4 ? 'text-emerald-500' : 'text-rose-500'}`}>
                      {grade.value.toFixed(1)}
                    </span>
                    <button onClick={() => setEditingGradeId(grade.id)} className="text-gray-300 hover:text-primary bg-gray-50 p-2 rounded-lg transition-colors">
                      <Edit2 size={16} />
                    </button>
                    <button onClick={() => deleteGrade(grade.id)} className="text-gray-300 hover:text-danger bg-gray-50 p-2 rounded-lg transition-colors">
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))}
              
              <button 
                onClick={() => setIsAddingGrade(true)}
                className="w-full py-4 border-2 border-dashed border-gray-200 rounded-2xl text-gray-400 font-bold flex items-center justify-center gap-2 hover:border-primary hover:text-primary hover:bg-indigo-50/50 transition-all active:scale-95"
              >
                <Plus size={20} />
                Agregar Nota
              </button>
            </div>
          </div>
        )}

        {activeTab === 'simulator' && <SimulatorTab />}

        {activeTab === 'attendance' && <div className="animate-fade-in"><AttendanceTracker course={course} onUpdate={onUpdate} /></div>}
        
        {activeTab === 'settings' && <div className="animate-fade-in"><SettingsTab /></div>}
      </div>

      {(editingGradeId || isAddingGrade) && <GradeForm />}
    </div>
  );
};

export default CourseDetail;