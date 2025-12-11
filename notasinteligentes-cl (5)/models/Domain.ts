
// CLASE ABSTRACTA (Requisito: 1 clase abstracta o interface base)
export abstract class BaseEntity {
  protected _id: string;
  protected _createdAt: Date;

  constructor(id: string, createdAt: Date = new Date()) {
    this._id = id;
    this._createdAt = createdAt;
  }

  // Encapsulamiento: Getters
  public get id(): string { return this._id; }
  public get createdAt(): Date { return this._createdAt; }

  // Método polimórfico (puede ser sobreescrito)
  public abstract isValid(): boolean;
}

// DTOs para transferencia de datos (simula la capa de Data en KMP)
export interface GradeDTO { id: string; name: string; value: number; weight: number; date: string; }
export interface AttendanceDTO { date: string; status: 'PRESENT' | 'ABSENT' | 'CANCELLED'; }
export interface ScheduleDTO { id: string; day: number; start: string; end: string; room?: string; }
export interface CourseDTO { id: string; name: string; grades: GradeDTO[]; attendance: AttendanceDTO[]; schedule: ScheduleDTO[]; }

// CLASE EVALUACIÓN (Herencia)
export class Grade extends BaseEntity {
  private _name: string;
  private _value: number;  // 1.0 - 7.0
  private _weight: number; // 0 - 100
  private _date: Date;

  constructor(id: string, name: string, value: number, weight: number, date: string) {
    super(id);
    this._name = name;
    this._value = this.validateGrade(value);
    this._weight = weight;
    this._date = new Date(date);
  }

  // Encapsulamiento con Validaciones (Setters)
  private validateGrade(val: number): number {
    if (val < 1.0) return 1.0;
    if (val > 7.0) return 7.0;
    return val;
  }

  public get name(): string { return this._name; }
  public get value(): number { return this._value; }
  public get weight(): number { return this._weight; }
  public get dateStr(): string { return this._date.toISOString().split('T')[0]; }

  public isValid(): boolean {
    return this._name.length > 0 && this._weight > 0;
  }

  public toDTO(): GradeDTO {
    return { id: this.id, name: this.name, value: this.value, weight: this.weight, date: this.dateStr };
  }
}

// CLASE HORARIO
export class ScheduleItem extends BaseEntity {
  private _dayOfWeek: number;
  private _startTime: string;
  private _endTime: string;
  private _room: string;

  constructor(id: string, day: number, start: string, end: string, room: string = '') {
    super(id);
    this._dayOfWeek = day;
    this._startTime = start;
    this._endTime = end;
    this._room = room;
  }

  public get dayOfWeek(): number { return this._dayOfWeek; }
  public get startTime(): string { return this._startTime; }
  public get endTime(): string { return this._endTime; }
  public get room(): string { return this._room; }

  public isValid(): boolean {
    return this._startTime < this._endTime;
  }

  public toDTO(): ScheduleDTO {
    return { id: this.id, day: this.dayOfWeek, start: this.startTime, end: this.endTime, room: this.room };
  }
}

// CLASE ASISTENCIA
export enum AttendanceStatus {
  PRESENT = 'PRESENT',
  ABSENT = 'ABSENT',
  CANCELLED = 'CANCELLED'
}

export class AttendanceRecord {
  constructor(public date: string, public status: AttendanceStatus) {}
}

// CLASE PRINCIPAL: CURSO (Lógica de Negocio Pesada)
export class Course extends BaseEntity {
  private _name: string;
  private _grades: Grade[];
  private _schedule: ScheduleItem[];
  private _attendance: AttendanceRecord[];
  
  // Constantes de Dominio
  private static readonly PASSING_GRADE = 4.0;
  private static readonly MAX_GRADE = 7.0;

  constructor(id: string, name: string) {
    super(id);
    this._name = name;
    this._grades = [];
    this._schedule = [];
    this._attendance = [];
  }

  // Métodos de Gestión (Lógica de Negocio)
  public addGrade(grade: Grade): void {
    this._grades.push(grade);
  }

  public removeGrade(id: string): void {
    this._grades = this._grades.filter(g => g.id !== id);
  }

  public addSchedule(item: ScheduleItem): void {
    this._schedule.push(item);
  }

  public updateAttendance(date: string, status: AttendanceStatus): void {
    // Eliminar existente si hay
    this._attendance = this._attendance.filter(a => a.date !== date);
    // Agregar nueva si no es para borrar (lógica de UI manejada aquí parcialmente)
    this._attendance.push(new AttendanceRecord(date, status));
  }

  public removeAttendance(date: string): void {
    this._attendance = this._attendance.filter(a => a.date !== date);
  }

  // CÁLCULOS (Lógica de Negocio encapsulada)
  
  public calculateAverage(): number {
    if (this._grades.length === 0) return 0;
    
    let weightedSum = 0;
    let totalWeight = 0;

    for (const grade of this._grades) {
      weightedSum += grade.value * grade.weight;
      totalWeight += grade.weight;
    }

    if (totalWeight === 0) return 0;
    return weightedSum / totalWeight;
  }

  public getProgress(): number {
    return this._grades.reduce((acc, g) => acc + g.weight, 0);
  }

  public getNeededForApproval(): number {
    const currentAvg = this.calculateAverage();
    const progress = this.getProgress();
    const remaining = 100 - progress;

    if (remaining <= 0) return 0; // Ya se terminó el curso

    // Fórmula: (NotaAprobación * 100 - SumaPonderadaActual) / PesoRestante
    const currentWeighted = this._grades.reduce((acc, g) => acc + (g.value * g.weight), 0);
    const targetScore = Course.PASSING_GRADE * 100;
    
    return (targetScore - currentWeighted) / remaining;
  }

  public getAttendancePercentage(): number {
    const validClasses = this._attendance.filter(a => a.status !== AttendanceStatus.CANCELLED);
    if (validClasses.length === 0) return 100; // Asumimos 100% si no hay registros

    const present = validClasses.filter(a => a.status === AttendanceStatus.PRESENT).length;
    return (present / validClasses.length) * 100;
  }

  // Getters públicos
  public get name(): string { return this._name; }
  public get grades(): Grade[] { return [...this._grades]; } // Copia defensiva
  public get schedule(): ScheduleItem[] { return [...this._schedule]; }
  public get attendance(): AttendanceRecord[] { return [...this._attendance]; }

  public isValid(): boolean {
    return this._name.length > 0;
  }

  // Hydration / Serialization (Mapping)
  public static fromDTO(dto: CourseDTO): Course {
    const course = new Course(dto.id, dto.name);
    
    dto.grades.forEach(g => {
      course.addGrade(new Grade(g.id, g.name, g.value, g.weight, g.date));
    });

    dto.schedule.forEach(s => {
      course.addSchedule(new ScheduleItem(s.id, s.day, s.start, s.end, s.room));
    });

    dto.attendance.forEach(a => {
      course.updateAttendance(a.date, a.status as AttendanceStatus);
    });

    return course;
  }

  public toDTO(): CourseDTO {
    return {
      id: this.id,
      name: this.name,
      grades: this._grades.map(g => g.toDTO()),
      schedule: this._schedule.map(s => s.toDTO()),
      attendance: this._attendance.map(a => ({ date: a.date, status: a.status }))
    };
  }
}
