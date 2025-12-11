
import React, { useState } from 'react';
import { ArrowLeft, Copy, Check, FileCode, Folder } from 'lucide-react';

// CÓDIGO KOTLIN - DOMINIO (Cumple con POO, Herencia, Abstracción, Encapsulamiento)
const CODE_DOMAIN = `package cl.ucm.notas.shared.domain

import kotlinx.datetime.*
import kotlinx.serialization.Serializable

// 1. CLASE ABSTRACTA / INTERFACE (Base del dominio)
@Serializable
abstract class BaseEntity(
    val id: String = generateUUID()
) {
    val createdAt: Long = Clock.System.now().toEpochMilliseconds()
    
    // Método abstracto (Polimorfismo)
    abstract fun isValid(): Boolean
}

// 2. HERENCIA Y ENCAPSULAMIENTO
@Serializable
class Grade(
    override val id: String,
    var name: String,
    value: Double,
    weight: Int,
    var date: String // ISO 8601
) : BaseEntity(id) {

    // Propiedades encapsuladas con validación (Setters personalizados)
    var value: Double = value
        set(newVal) {
            // Escala chilena 1.0 a 7.0
            field = newVal.coerceIn(1.0, 7.0)
        }

    var weight: Int = weight
        set(newVal) {
            field = newVal.coerceIn(0, 100)
        }

    init {
        // Forzar validación inicial
        this.value = value
        this.weight = weight
    }

    override fun isValid(): Boolean {
        return name.isNotBlank() && weight > 0
    }
}

// 3. CLASE SCHEDULE (Horario)
@Serializable
class ScheduleItem(
    override val id: String,
    var dayOfWeek: Int, // 1=Lunes, 7=Domingo
    var startTime: String,
    var endTime: String,
    var room: String = ""
) : BaseEntity(id) {

    override fun isValid(): Boolean {
        return startTime < endTime && dayOfWeek in 1..7
    }
}

// 4. CLASE ATTENDANCE (Asistencia)
enum class AttendanceStatus { PRESENT, ABSENT, CANCELLED }

@Serializable
data class AttendanceRecord(
    val date: String,
    val status: AttendanceStatus
)

// 5. CLASE PRINCIPAL COURSE (Lógica de Negocio)
@Serializable
class Course(
    override val id: String,
    var name: String,
    private val _grades: MutableList<Grade> = mutableListOf(),
    private val _schedule: MutableList<ScheduleItem> = mutableListOf(),
    private val _attendance: MutableList<AttendanceRecord> = mutableListOf()
) : BaseEntity(id) {

    // Getters públicos (Encapsulamiento de listas)
    val grades: List<Grade> get() = _grades.toList()
    val schedule: List<ScheduleItem> get() = _schedule.toList()
    val attendance: List<AttendanceRecord> get() = _attendance.toList()

    // LÓGICA DE NEGOCIO (Métodos)
    
    fun addGrade(grade: Grade) {
        _grades.add(grade)
    }

    fun calculateAverage(): Double {
        if (_grades.isEmpty()) return 0.0
        
        var weightedSum = 0.0
        var totalWeight = 0
        
        for (g in _grades) {
            weightedSum += g.value * g.weight
            totalWeight += g.weight
        }
        
        return if (totalWeight == 0) 0.0 else weightedSum / totalWeight
    }

    fun getProgress(): Int {
        return _grades.sumOf { it.weight }
    }

    fun getNeededForApproval(passingGrade: Double = 4.0): Double {
        val currentAvg = calculateAverage()
        val progress = getProgress()
        val remaining = 100 - progress
        
        if (remaining <= 0) return 0.0 // Curso finalizado
        
        // Fórmula matemática
        val currentWeighted = _grades.sumOf { it.value * it.weight }
        val targetScore = passingGrade * 100
        
        return (targetScore - currentWeighted) / remaining
    }
    
    fun markAttendance(date: String, status: AttendanceStatus) {
        _attendance.removeIf { it.date == date }
        _attendance.add(AttendanceRecord(date, status))
    }

    override fun isValid(): Boolean {
        return name.isNotBlank()
    }
}

// Helper para UUID en KMP
expect fun generateUUID(): String
`;

const CODE_PERSISTENCE = `package cl.ucm.notas.shared.data

import cl.ucm.notas.shared.domain.Course
import kotlinx.serialization.encodeToString
import kotlinx.serialization.decodeFromString
import kotlinx.serialization.json.Json

// 6. PERSISTENCIA (Clase independiente)
class PersistenceLocal(private val storage: KeyValueStorage) {

    private val json = Json { ignoreUnknownKeys = true }
    private val KEY_COURSES = "courses_data_v1"

    fun saveCourses(courses: List<Course>) {
        val data = json.encodeToString(courses)
        storage.putString(KEY_COURSES, data)
    }

    fun getCourses(): List<Course> {
        val data = storage.getString(KEY_COURSES) ?: return emptyList()
        return try {
            json.decodeFromString(data)
        } catch (e: Exception) {
            emptyList()
        }
    }
}

// Interface para abstraer SharedPreferences (Android) o UserDefaults (iOS)
interface KeyValueStorage {
    fun putString(key: String, value: String)
    fun getString(key: String): String?
}
`;

const FILES = [
    { name: 'Domain.kt', code: CODE_DOMAIN, desc: 'Lógica de Negocio, Herencia, POO' },
    { name: 'PersistenceLocal.kt', code: CODE_PERSISTENCE, desc: 'Manejo de JSON y Almacenamiento' }
];

export default function KotlinCodeViewer({ onBack }: { onBack: () => void }) {
  const [activeFile, setActiveFile] = useState(0);
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(FILES[activeFile].code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="flex flex-col h-full bg-gray-900 text-white">
      {/* Header */}
      <div className="flex items-center p-4 border-b border-gray-700 bg-gray-800">
        <button onClick={onBack} className="p-2 hover:bg-gray-700 rounded-lg mr-2">
            <ArrowLeft size={20} />
        </button>
        <div>
            <h1 className="font-bold text-lg flex items-center gap-2">
                <FileCode size={20} className="text-blue-400" />
                Código Android / KMP
            </h1>
            <p className="text-xs text-gray-400">Listo para copiar a Android Studio</p>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <div className="w-1/3 border-r border-gray-700 bg-gray-900 overflow-y-auto">
            <div className="p-3 text-xs font-bold text-gray-500 uppercase tracking-wider flex items-center gap-1">
                <Folder size={12} />
                shared/src/commonMain
            </div>
            {FILES.map((file, idx) => (
                <button
                    key={idx}
                    onClick={() => setActiveFile(idx)}
                    className={`w-full text-left p-4 border-b border-gray-800 hover:bg-gray-800 transition-colors ${activeFile === idx ? 'bg-gray-800 border-l-4 border-blue-500' : 'text-gray-400'}`}
                >
                    <div className="font-mono text-sm font-bold text-blue-300">{file.name}</div>
                    <div className="text-xs text-gray-500 mt-1">{file.desc}</div>
                </button>
            ))}
        </div>

        {/* Code View */}
        <div className="flex-1 flex flex-col bg-[#1e1e1e]">
            <div className="flex justify-between items-center p-2 bg-[#252526] border-b border-black">
                <span className="text-xs text-gray-400 font-mono ml-2">{FILES[activeFile].name}</span>
                <button 
                    onClick={handleCopy}
                    className="flex items-center gap-2 px-3 py-1.5 bg-blue-600 hover:bg-blue-500 rounded text-xs font-bold transition-colors"
                >
                    {copied ? <Check size={14} /> : <Copy size={14} />}
                    {copied ? '¡Copiado!' : 'Copiar'}
                </button>
            </div>
            <pre className="flex-1 overflow-auto p-4 text-sm font-mono leading-relaxed text-gray-300">
                <code>{FILES[activeFile].code}</code>
            </pre>
        </div>
      </div>
    </div>
  );
}
