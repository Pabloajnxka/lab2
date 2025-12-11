
import { Course, CourseDTO } from '../models/Domain';

// Módulo de Persistencia (Simula acceso a Base de Datos Local/Room en Android)
const STORAGE_KEY = 'academic_tracker_domain_v2';

export class PersistenceManager {
  
  // Obtiene y transforma el JSON crudo en Objetos Reales (Hydration)
  static getCourses(): Course[] {
    const data = localStorage.getItem(STORAGE_KEY);
    if (!data) return [];
    
    try {
      const dtos: CourseDTO[] = JSON.parse(data);
      // Mapeo de DTO -> Entidad de Dominio
      return dtos.map(dto => Course.fromDTO(dto));
    } catch (e) {
      console.error("Error parsing data", e);
      return [];
    }
  }

  // Transforma Objetos Reales a JSON para guardar (Serialization)
  static saveCourses(courses: Course[]): void {
    const dtos = courses.map(c => c.toDTO());
    localStorage.setItem(STORAGE_KEY, JSON.stringify(dtos));
  }

  static addCourse(name: string): Course {
    const courses = this.getCourses();
    const newCourse = new Course(Math.random().toString(36).substr(2, 9), name);
    courses.push(newCourse);
    this.saveCourses(courses);
    return newCourse;
  }

  static updateCourse(updatedCourse: Course): void {
    const courses = this.getCourses();
    const index = courses.findIndex(c => c.id === updatedCourse.id);
    if (index !== -1) {
      courses[index] = updatedCourse;
      this.saveCourses(courses);
    }
  }

  static deleteCourse(id: string): void {
    const courses = this.getCourses().filter(c => c.id !== id);
    this.saveCourses(courses);
  }
}
