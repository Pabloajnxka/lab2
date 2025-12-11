import React, { useState } from 'react';
import { Course, AttendanceStatus } from '../models/Domain';
import { DAYS_OF_WEEK } from '../types';
import { MapPin, Clock, Check, X, Ban, Calendar as CalendarIcon, ChevronLeft, ChevronRight } from 'lucide-react';

interface Props {
  courses: Course[];
  onUpdateCourse: (course: Course) => void;
  onScanClick: () => void;
}

const getCoursePastelColor = (name: string) => {
    const colors = [
      'bg-blue-100 text-blue-800 border-blue-200', 
      'bg-indigo-100 text-indigo-800 border-indigo-200', 
      'bg-purple-100 text-purple-800 border-purple-200', 
      'bg-pink-100 text-pink-800 border-pink-200', 
      'bg-rose-100 text-rose-800 border-rose-200', 
      'bg-orange-100 text-orange-800 border-orange-200', 
      'bg-emerald-100 text-emerald-800 border-emerald-200',
      'bg-teal-100 text-teal-800 border-teal-200'
    ];
    let hash = 0;
    for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
    return colors[Math.abs(hash) % colors.length];
};

const ScheduleView: React.FC<Props> = ({ courses, onUpdateCourse, onScanClick }) => {
  const [selectedDate, setSelectedDate] = useState(new Date());

  const vibrate = () => {
    if (typeof navigator !== 'undefined' && navigator.vibrate) navigator.vibrate(10);
  };

  const getWeekDates = (baseDate: Date) => {
    const dates = [];
    const current = new Date(baseDate);
    const day = current.getDay();
    const diff = current.getDate() - day + (day === 0 ? -6 : 1);
    const monday = new Date(current.setDate(diff));

    for (let i = 0; i < 7; i++) {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      dates.push(d);
    }
    return dates;
  };

  const [weekDates, setWeekDates] = useState<Date[]>(getWeekDates(new Date()));

  const changeWeek = (offset: number) => {
    vibrate();
    const newBase = new Date(weekDates[0]);
    newBase.setDate(newBase.getDate() + (offset * 7));
    setWeekDates(getWeekDates(newBase));
  };

  const daySchedule = courses.flatMap(course => {
    const jsDay = selectedDate.getDay();
    const ourDay = jsDay === 0 ? 7 : jsDay;

    return course.schedule
      .filter(s => Number(s.dayOfWeek) === ourDay) // Force Number cast for safety
      .map(s => ({
        id: s.id,
        startTime: s.startTime,
        endTime: s.endTime,
        room: s.room,
        dayOfWeek: s.dayOfWeek,
        courseId: course.id,
        courseName: course.name
      }));
  }).sort((a, b) => a.startTime.localeCompare(b.startTime));

  const handleAttendance = (courseId: string, status: AttendanceStatus) => {
    vibrate();
    const course = courses.find(c => c.id === courseId);
    if (!course) return;

    const dateStr = selectedDate.toISOString().split('T')[0];
    const currentStatus = course.attendance.find(r => r.date === dateStr)?.status;
    
    if (currentStatus === status) {
        course.removeAttendance(dateStr);
    } else {
        course.updateAttendance(dateStr, status);
    }

    onUpdateCourse(course);
  };

  const getAttendanceStatus = (courseId: string) => {
    const course = courses.find(c => c.id === courseId);
    const dateStr = selectedDate.toISOString().split('T')[0];
    return course?.attendance.find(r => r.date === dateStr)?.status;
  };

  return (
    <div className="flex flex-col h-full">
      {/* Date Selector Header */}
      <div className="bg-white/80 backdrop-blur-md sticky top-0 z-20 shadow-sm pb-3">
        <div className="flex items-center justify-between px-4 py-3">
          <button onClick={() => changeWeek(-1)} className="p-2 bg-gray-50 text-gray-600 rounded-full hover:bg-gray-100 active:scale-90 transition-transform"><ChevronLeft size={20} /></button>
          <h2 className="font-bold text-gray-800 capitalize text-lg">
            {selectedDate.toLocaleString('es-CL', { month: 'long', year: 'numeric' })}
          </h2>
          <button onClick={() => changeWeek(1)} className="p-2 bg-gray-50 text-gray-600 rounded-full hover:bg-gray-100 active:scale-90 transition-transform"><ChevronRight size={20} /></button>
        </div>
        
        <div className="flex justify-between px-3 overflow-x-auto no-scrollbar py-1">
          {weekDates.map((date, idx) => {
            const isSelected = date.toDateString() === selectedDate.toDateString();
            const isToday = date.toDateString() === new Date().toDateString();
            const dayName = DAYS_OF_WEEK[date.getDay()] || '';

            return (
              <button
                key={idx}
                onClick={() => { vibrate(); setSelectedDate(date); }}
                className={`flex flex-col items-center justify-center min-w-[3.2rem] h-[4.5rem] mx-1 rounded-2xl transition-all duration-300 ${
                    isSelected 
                        ? 'bg-gradient-to-b from-primary to-indigo-600 text-white shadow-lg shadow-indigo-300 scale-105' 
                        : 'bg-white border border-gray-100 text-gray-400 hover:bg-gray-50'
                }`}
              >
                <span className={`text-[10px] uppercase font-bold tracking-wider mb-1 ${isSelected ? 'opacity-80' : ''}`}>{dayName.substring(0, 3)}</span>
                <span className="text-xl font-bold">{date.getDate()}</span>
                {isToday && (
                    <div className={`w-1.5 h-1.5 rounded-full mt-1 ${isSelected ? 'bg-white' : 'bg-secondary'}`}></div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Schedule List */}
      <div className="p-5 space-y-4 pb-24 overflow-y-auto flex-1 bg-transparent">
        {daySchedule.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-gray-400 animate-fade-in">
            <div className="bg-white p-6 rounded-full shadow-sm mb-4">
                <CalendarIcon size={40} className="text-indigo-200" />
            </div>
            <p className="font-medium text-gray-500">Día libre de clases</p>
            <p className="text-xs text-gray-400">¡Aprovecha para descansar o estudiar!</p>
            <button onClick={onScanClick} className="mt-6 text-primary font-bold text-sm hover:underline bg-white px-4 py-2 rounded-full shadow-sm">
              ¿Falta algo? Escanear Horario
            </button>
          </div>
        ) : (
          daySchedule.map((item, idx) => {
            const status = getAttendanceStatus(item.courseId);
            const colorTheme = getCoursePastelColor(item.courseName);
            
            return (
              <div key={idx} className={`animate-slide-up bg-white rounded-2xl p-0 shadow-sm border border-gray-100 flex flex-col overflow-hidden transition-all`} style={{ animationDelay: `${idx * 0.1}s` }}>
                
                {/* Header Strip with Color */}
                <div className={`px-5 py-4 ${colorTheme.split(' ')[0]} bg-opacity-40 flex justify-between items-start`}>
                   <div>
                       <h3 className={`font-bold text-lg ${colorTheme.split(' ')[1]}`}>{item.courseName}</h3>
                       <div className="flex items-center gap-3 mt-1 text-sm opacity-80 text-gray-600">
                          <div className="flex items-center gap-1 bg-white/60 px-2 py-0.5 rounded-md backdrop-blur-sm">
                            <Clock size={13} />
                            <span className="font-medium">{item.startTime} - {item.endTime}</span>
                          </div>
                          {item.room && (
                            <div className="flex items-center gap-1">
                              <MapPin size={13} />
                              <span className="font-medium">{item.room}</span>
                            </div>
                          )}
                       </div>
                   </div>
                   
                   {status && (
                     <div className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wide border shadow-sm
                       ${status === AttendanceStatus.PRESENT ? 'bg-emerald-100 text-emerald-600 border-emerald-200' : ''}
                       ${status === AttendanceStatus.ABSENT ? 'bg-rose-100 text-rose-600 border-rose-200' : ''}
                       ${status === AttendanceStatus.CANCELLED ? 'bg-gray-100 text-gray-500 border-gray-200' : ''}
                     `}>
                       {status === AttendanceStatus.PRESENT ? 'Asistió' : status === AttendanceStatus.ABSENT ? 'Faltó' : 'Cancelada'}
                     </div>
                   )}
                </div>

                {/* Actions */}
                <div className="p-3 bg-white flex gap-2">
                  <button 
                    onClick={() => handleAttendance(item.courseId, AttendanceStatus.PRESENT)}
                    className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-sm font-bold transition-all active:scale-95 border ${status === AttendanceStatus.PRESENT ? 'bg-emerald-500 border-emerald-600 text-white shadow-md shadow-emerald-200' : 'bg-gray-50 border-gray-100 text-gray-500 hover:bg-gray-100'}`}
                  >
                    <Check size={16} strokeWidth={3} /> Asistí
                  </button>
                  <button 
                    onClick={() => handleAttendance(item.courseId, AttendanceStatus.ABSENT)}
                    className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-sm font-bold transition-all active:scale-95 border ${status === AttendanceStatus.ABSENT ? 'bg-rose-500 border-rose-600 text-white shadow-md shadow-rose-200' : 'bg-gray-50 border-gray-100 text-gray-500 hover:bg-gray-100'}`}
                  >
                    <X size={16} strokeWidth={3} /> Falté
                  </button>
                  <button 
                    onClick={() => handleAttendance(item.courseId, AttendanceStatus.CANCELLED)}
                    className={`w-12 flex items-center justify-center rounded-xl transition-all active:scale-95 border ${status === AttendanceStatus.CANCELLED ? 'bg-gray-600 text-white border-gray-700' : 'bg-gray-50 border-gray-100 text-gray-400 hover:bg-gray-200'}`}
                  >
                    <Ban size={18} />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default ScheduleView;