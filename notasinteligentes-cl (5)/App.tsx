
import React, { useEffect, useState } from 'react';
import { Plus, BookOpen, Calendar, Camera } from 'lucide-react';
import { Course, Grade, ScheduleItem } from './models/Domain';
import { PersistenceManager } from './services/storageService'; // Renamed service
import CourseCard from './components/CourseCard';
import CourseDetail from './components/CourseDetail';
import ScannerModal from './components/ScannerModal';
import ScheduleView from './components/ScheduleView';
import DashboardView from './components/DashboardView';
import KotlinCodeViewer from './components/KotlinCodeViewer';

// Helper for haptics
const vibrate = (ms: number = 10) => {
  if (typeof navigator !== 'undefined' && navigator.vibrate) {
    navigator.vibrate(ms);
  }
};

function App() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [showScanner, setShowScanner] = useState(false);
  const [showKotlinCode, setShowKotlinCode] = useState(false);
  const [currentView, setCurrentView] = useState<'dashboard' | 'schedule'>('dashboard');
  
  // Load data on mount using PersistenceManager
  useEffect(() => {
    const loadedCourses = PersistenceManager.getCourses();
    setCourses(loadedCourses);
    checkNotifications(loadedCourses);
    
    // Initial history state replacement
    window.history.replaceState({ view: 'root' }, '');
  }, []);

  // --- Android Back Button Handling (History API) ---
  useEffect(() => {
    const handlePopState = (event: PopStateEvent) => {
      if (showScanner) {
        setShowScanner(false);
        return;
      }
      if (showKotlinCode) {
        setShowKotlinCode(false);
        return;
      }
      if (selectedCourse) {
        setSelectedCourse(null);
        return;
      }
      if (currentView === 'schedule') {
        setCurrentView('dashboard');
        return;
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [showScanner, selectedCourse, currentView, showKotlinCode]);

  const pushHistory = (state: any) => {
    window.history.pushState(state, '');
  };

  const checkNotifications = (currentCourses: Course[]) => {
    if (!('Notification' in window)) return;
    if (Notification.permission !== 'granted' && Notification.permission !== 'denied') {
      Notification.requestPermission();
    }

    const today = new Date().getDay(); // 0-6
    const mappedToday = today === 0 ? 7 : today; // 1-7
    const todayStr = new Date().toDateString();
    const lastNotified = sessionStorage.getItem('last_notification_date');

    if (lastNotified === todayStr) return;

    const todaysClasses = currentCourses.filter(c => 
      c.schedule.some(s => s.dayOfWeek === mappedToday)
    );

    if (todaysClasses.length > 0 && Notification.permission === 'granted') {
      const classNames = todaysClasses.map(c => c.name).join(', ');
      new Notification(`¡Clases de Hoy! 🎓`, {
        body: `Recuerda que hoy tienes: ${classNames}. ¡Marca tu asistencia!`,
        icon: '/favicon.ico'
      });
      sessionStorage.setItem('last_notification_date', todayStr);
    }
  };

  const handleCreateCourse = () => {
    vibrate(20);
    const name = prompt("Nombre del curso:");
    if (name) {
      const newCourse = PersistenceManager.addCourse(name);
      setCourses(PersistenceManager.getCourses());
    }
  };

  const handleUpdateCourse = (updated: Course) => {
    PersistenceManager.updateCourse(updated);
    setCourses(PersistenceManager.getCourses());
    if (selectedCourse?.id === updated.id) {
        setSelectedCourse(updated);
    }
  };

  const handleDeleteCourse = (id: string) => {
    vibrate(50);
    PersistenceManager.deleteCourse(id);
    setCourses(PersistenceManager.getCourses());
    window.history.back();
  };

  const handleScanGradesSave = (courseName: string, grades: Partial<Grade>[]) => {
    vibrate(50);
    let course = courses.find(c => c.name.toLowerCase() === courseName.toLowerCase());
    if (!course) {
      course = PersistenceManager.addCourse(courseName);
      // Re-fetch to get object reference
      const all = PersistenceManager.getCourses();
      course = all.find(c => c.id === course?.id)!;
    }

    // Use Domain Methods
    grades.forEach(g => {
        // Cast to any to access DTO-like props from scanner for creation
        const val: any = g;
        const newGrade = new Grade(
            Math.random().toString(36).substr(2, 9),
            val.name || 'Nota Escaneada',
            val.value || 1.0,
            val.weight || 0,
            new Date().toISOString().split('T')[0]
        );
        course!.addGrade(newGrade);
    });

    PersistenceManager.updateCourse(course);
    setCourses(PersistenceManager.getCourses());
    
    window.history.back(); 
    pushHistory({ view: 'detail' });
    setSelectedCourse(course);
  };

  const handleScanScheduleSave = (scheduleItems: { courseName: string, day: number, start: string, end: string, room: string }[]) => {
    vibrate(50);
    
    // 1. Get current state from Persistence
    let freshCourses = PersistenceManager.getCourses();
    let madeChanges = false;
    const coursesToSave = new Map<string, Course>(); // Cache to batch updates

    // 2. Process all items
    scheduleItems.forEach(item => {
      // Clean up course name (remove quotes, extra spaces)
      const cleanName = item.courseName.trim().replace(/^["']|["']$/g, '');
      if (!cleanName) return;

      // Find course in our cache OR in fresh persistence
      let course = coursesToSave.get(cleanName.toLowerCase()) || 
                   freshCourses.find(c => c.name.toLowerCase().includes(cleanName.toLowerCase()) || cleanName.toLowerCase().includes(c.name.toLowerCase()));
      
      if (!course) {
        // Create new course immediately using PersistenceManager, then get it back
        const newCourse = PersistenceManager.addCourse(cleanName);
        freshCourses = PersistenceManager.getCourses(); // Refresh master list
        course = freshCourses.find(c => c.id === newCourse.id)!;
      }

      // Check for duplicates
      const isDuplicate = course.schedule.some(s => s.dayOfWeek === item.day && s.startTime === item.start);
      
      if (!isDuplicate) {
        // Add schedule item
        course.addSchedule(new ScheduleItem(
            Math.random().toString(36).substr(2, 9),
            item.day,
            item.start,
            item.end,
            item.room
        ));
        
        // Mark for saving
        coursesToSave.set(cleanName.toLowerCase(), course);
        // Also update map by ID to ensure we don't duplicate objects if name varies slightly
        madeChanges = true;
      }
    });

    // 3. Batch save
    if (madeChanges) {
      coursesToSave.forEach(course => {
        PersistenceManager.updateCourse(course);
      });
      setCourses(PersistenceManager.getCourses());
      alert("¡Horario importado correctamente!");
    } else {
      alert("No se encontraron clases nuevas.");
    }
    
    window.history.back();
    setCurrentView('schedule');
  };

  // View: Kotlin Code
  if (showKotlinCode) {
    return (
        <KotlinCodeViewer onBack={() => { vibrate(10); window.history.back(); }} />
    );
  }

  // View: Course Detail
  if (selectedCourse) {
    return (
      <CourseDetail 
        course={selectedCourse} 
        onBack={() => { vibrate(10); window.history.back(); }} 
        onUpdate={handleUpdateCourse}
        onDelete={handleDeleteCourse}
      />
    );
  }

  // View: Dashboard / Schedule
  return (
    <div className="flex flex-col h-full bg-gray-50">
      {/* Top Bar */}
      <header className="bg-white shadow-sm px-6 py-4 flex justify-between items-center z-10">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">
            {currentView === 'dashboard' ? 'Mis Notas 🇨🇱' : 'Mi Horario'}
          </h1>
          <p className="text-xs text-gray-500 font-medium">Gestión Académica</p>
        </div>
        {currentView === 'dashboard' && (
          <button 
            onClick={handleCreateCourse} 
            className="bg-primary text-white p-2 rounded-full shadow-lg hover:bg-indigo-700 active:scale-95 transition-all"
          >
            <Plus size={24} />
          </button>
        )}
      </header>

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto no-scrollbar">
        {currentView === 'dashboard' ? (
          <DashboardView 
            courses={courses}
            onCourseClick={(course) => {
                vibrate(10);
                pushHistory({ view: 'detail', id: course.id });
                setSelectedCourse(course);
            }}
            onCreateCourse={handleCreateCourse}
            onViewCode={() => {
                vibrate(10);
                pushHistory({ view: 'code' });
                setShowKotlinCode(true);
            }}
          />
        ) : (
          <ScheduleView 
            courses={courses} 
            onUpdateCourse={handleUpdateCourse}
            onScanClick={() => {
                vibrate(10);
                pushHistory({ view: 'scanner' });
                setShowScanner(true);
            }}
          />
        )}
      </main>

      {/* FAB */}
      <div className="fixed bottom-20 right-6 z-20">
         <button 
           onClick={() => {
             vibrate(10);
             pushHistory({ view: 'scanner' });
             setShowScanner(true);
           }}
           className="bg-secondary text-white w-14 h-14 rounded-full shadow-xl flex items-center justify-center animate-bounce-slow active:scale-90 transition-transform"
         >
           <Camera size={28} />
         </button>
      </div>

      {/* Bottom Nav */}
      <nav className="bg-white border-t border-gray-200 h-16 flex items-center justify-around px-6 fixed bottom-0 w-full z-10 pb-safe">
        <button 
          onClick={() => { vibrate(10); setCurrentView('dashboard'); }}
          className={`flex flex-col items-center transition-colors ${currentView === 'dashboard' ? 'text-primary' : 'text-gray-400 hover:text-gray-600'}`}
        >
          <BookOpen size={24} />
          <span className="text-[10px] font-medium mt-1">Cursos</span>
        </button>
        <div className="w-10"></div>
        <button 
          onClick={() => { vibrate(10); setCurrentView('schedule'); }}
          className={`flex flex-col items-center transition-colors ${currentView === 'schedule' ? 'text-primary' : 'text-gray-400 hover:text-gray-600'}`}
        >
          <Calendar size={24} />
          <span className="text-[10px] font-medium mt-1">Horario</span>
        </button>
      </nav>

      {showScanner && (
        <ScannerModal 
          onClose={() => { vibrate(10); window.history.back(); }} 
          onSaveGrades={handleScanGradesSave}
          onSaveSchedule={handleScanScheduleSave}
        />
      )}
    </div>
  );
}

export default App;
