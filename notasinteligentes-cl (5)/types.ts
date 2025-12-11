
// Re-exportamos del Dominio para mantener compatibilidad de imports
// En KMP, esto sería tu capa de "Shared/Common"
export { 
  Course, 
  Grade, 
  ScheduleItem as ClassSchedule, 
  AttendanceStatus, 
  AttendanceRecord 
} from './models/Domain';

export const CHILEAN_SCALE = {
  MIN: 1.0,
  MAX: 7.0,
  PASS: 4.0
};

export const DAYS_OF_WEEK = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
