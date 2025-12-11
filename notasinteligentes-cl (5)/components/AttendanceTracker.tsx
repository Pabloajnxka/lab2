
import React, { useState } from 'react';
import { Course, AttendanceStatus } from '../models/Domain';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight } from 'lucide-react';

interface Props {
  course: Course;
  onUpdate: (course: Course) => void;
}

const AttendanceTracker: React.FC<Props> = ({ course, onUpdate }) => {
  const [currentDate, setCurrentDate] = useState(new Date());

  const vibrate = () => {
     if (typeof navigator !== 'undefined' && navigator.vibrate) navigator.vibrate(10);
  };

  const getDaysInMonth = (year: number, month: number) => new Date(year, month + 1, 0).getDate();
  const getFirstDayOfMonth = (year: number, month: number) => new Date(year, month, 1).getDay();

  const handleStatusChange = (day: number, status: AttendanceStatus) => {
    vibrate();
    const dateStr = new Date(currentDate.getFullYear(), currentDate.getMonth(), day).toISOString().split('T')[0];
    
    // Usamos el método de dominio para actualizar
    course.updateAttendance(dateStr, status);
    onUpdate(course); // React re-render
  };

  const getStatusForDay = (day: number) => {
    const dateStr = new Date(currentDate.getFullYear(), currentDate.getMonth(), day).toISOString().split('T')[0];
    return course.attendance.find(r => r.date === dateStr)?.status;
  };

  const percentage = course.getAttendancePercentage();

  const renderCalendar = () => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const daysInMonth = getDaysInMonth(year, month);
    const firstDay = getFirstDayOfMonth(year, month); // 0 Sun, 1 Mon...
    
    const days = [];
    // Empty slots for start of month
    for (let i = 0; i < firstDay; i++) {
      days.push(<div key={`empty-${i}`} className="h-10"></div>);
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const status = getStatusForDay(day);
      let bgClass = 'bg-gray-50 text-gray-700 border border-gray-100';
      
      if (status === AttendanceStatus.PRESENT) bgClass = 'bg-success/20 text-success border-success/30';
      if (status === AttendanceStatus.ABSENT) bgClass = 'bg-danger/20 text-danger border-danger/30';
      if (status === AttendanceStatus.CANCELLED) bgClass = 'bg-gray-200 text-gray-400 border-gray-300';

      days.push(
        <button
          key={day}
          onClick={() => {
             // Cycle logic moved here for UI interaction, but state update goes through Domain
             if (!status) handleStatusChange(day, AttendanceStatus.PRESENT);
             else if (status === AttendanceStatus.PRESENT) handleStatusChange(day, AttendanceStatus.ABSENT);
             else if (status === AttendanceStatus.ABSENT) handleStatusChange(day, AttendanceStatus.CANCELLED);
             else {
                vibrate();
                const dateStr = new Date(year, month, day).toISOString().split('T')[0];
                course.removeAttendance(dateStr);
                onUpdate(course);
             }
          }}
          className={`h-10 w-full rounded-md flex items-center justify-center text-sm font-medium transition-all active:scale-95 ${bgClass}`}
        >
          {day}
        </button>
      );
    }
    return days;
  };

  return (
    <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 mt-4">
      <div className="flex justify-between items-center mb-4">
        <h3 className="font-bold text-gray-800 flex items-center gap-2">
          <CalendarIcon size={18} className="text-primary" />
          Asistencia
        </h3>
        <span className={`text-sm font-bold px-2 py-1 rounded-full ${percentage < 75 ? 'bg-danger/10 text-danger' : 'bg-success/10 text-success'}`}>
          {percentage.toFixed(0)}%
        </span>
      </div>

      <div className="flex justify-between items-center mb-4">
        <button onClick={() => { vibrate(); setCurrentDate(new Date(currentDate.setMonth(currentDate.getMonth() - 1))); }} className="p-1 hover:bg-gray-100 rounded">
          <ChevronLeft size={20} />
        </button>
        <span className="font-semibold text-gray-700">
          {currentDate.toLocaleString('es-CL', { month: 'long', year: 'numeric' })}
        </span>
        <button onClick={() => { vibrate(); setCurrentDate(new Date(currentDate.setMonth(currentDate.getMonth() + 1))); }} className="p-1 hover:bg-gray-100 rounded">
          <ChevronRight size={20} />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-2 mb-2">
        {['D','L','M','M','J','V','S'].map((d, i) => (
          <div key={i} className="text-center text-xs font-bold text-gray-400">{d}</div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-2">
        {renderCalendar()}
      </div>

      <div className="flex justify-center gap-4 mt-4 text-xs text-gray-500">
        <div className="flex items-center gap-1"><div className="w-3 h-3 rounded-full bg-success/20 border border-success/30"></div> Presente</div>
        <div className="flex items-center gap-1"><div className="w-3 h-3 rounded-full bg-danger/20 border border-danger/30"></div> Ausente</div>
        <div className="flex items-center gap-1"><div className="w-3 h-3 rounded-full bg-gray-200 border border-gray-300"></div> Cancelada</div>
      </div>
    </div>
  );
};

export default AttendanceTracker;
