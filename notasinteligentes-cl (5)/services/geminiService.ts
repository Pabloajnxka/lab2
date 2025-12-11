import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// Helper to convert file to base64 and get mimeType
export const fileToGenerativePart = async (file: File): Promise<{ mimeType: string; data: string }> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = reader.result as string;
      // Remove data url prefix (e.g. "data:image/jpeg;base64,")
      const base64Data = base64String.split(',')[1];
      resolve({
        mimeType: file.type,
        data: base64Data
      });
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

interface ExtractedGradeData {
  type: 'grades';
  courseName: string;
  grades: {
    name: string;
    value: number;
    weight: number;
  }[];
}

interface ExtractedScheduleData {
  type: 'schedule';
  classes: {
    courseName: string;
    dayOfWeek: number | string; // AI might return string despite instructions
    startTime: string; // HH:mm
    endTime: string;   // HH:mm
    room: string;
  }[];
}

// --- CLEANING UTILS ---

const cleanJsonString = (text: string): string => {
  // Remove Markdown code blocks
  let clean = text.replace(/```json/g, '').replace(/```/g, '');
  // Find the first '{' and last '}' to strip external text
  const firstOpen = clean.indexOf('{');
  const lastClose = clean.lastIndexOf('}');
  if (firstOpen !== -1 && lastClose !== -1) {
    clean = clean.substring(firstOpen, lastClose + 1);
  }
  return clean;
};

const normalizeScheduleData = (data: ExtractedScheduleData): any[] => {
  const dayMap: Record<string, number> = {
    'lunes': 1, 'monday': 1, 'mon': 1, 'lun': 1,
    'martes': 2, 'tuesday': 2, 'tue': 2, 'mar': 2,
    'miércoles': 3, 'miercoles': 3, 'wednesday': 3, 'wed': 3, 'mie': 3,
    'jueves': 4, 'thursday': 4, 'thu': 4, 'jue': 4,
    'viernes': 5, 'friday': 5, 'fri': 5, 'vie': 5,
    'sábado': 6, 'sabado': 6, 'saturday': 6, 'sat': 6, 'sab': 6,
    'domingo': 7, 'sunday': 7, 'sun': 7, 'dom': 7
  };

  const normalizeTime = (time: string) => {
    if (!time) return "00:00";
    // Fix "8:00" to "08:00"
    const parts = time.split(':');
    if (parts.length === 2) {
      const h = parts[0].padStart(2, '0');
      const m = parts[1].padStart(2, '0');
      return `${h}:${m}`;
    }
    return time;
  };

  return data.classes.map(c => {
    let day = 1;
    if (typeof c.dayOfWeek === 'number') {
      day = c.dayOfWeek;
    } else if (typeof c.dayOfWeek === 'string') {
      const lower = c.dayOfWeek.toLowerCase().trim();
      day = dayMap[lower] || 1; // Default to Monday if unknown
    }

    return {
      courseName: c.courseName || "Curso Sin Nombre",
      day: day,
      start: normalizeTime(c.startTime),
      end: normalizeTime(c.endTime),
      room: c.room || ""
    };
  });
};

// --- API CALLS ---

export const analyzeGradeImage = async (filePart: { mimeType: string; data: string }): Promise<ExtractedGradeData> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: {
        parts: [
          { inlineData: { mimeType: filePart.mimeType, data: filePart.data } },
          { text: "Analyze this image/document of academic grades. Extract the Course Name and a list of grades (name, value 1.0-7.0, weight 0-100%). Return JSON." }
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            type: { type: Type.STRING, enum: ['grades'] },
            courseName: { type: Type.STRING },
            grades: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  value: { type: Type.NUMBER },
                  weight: { type: Type.NUMBER }
                }
              }
            }
          }
        }
      }
    });

    const text = response.text;
    if (!text) throw new Error("No data returned from AI");
    
    return JSON.parse(cleanJsonString(text)) as ExtractedGradeData;

  } catch (error) {
    console.error("Gemini Grade Analysis Error:", error);
    throw error;
  }
};

export const analyzeScheduleImage = async (filePart: { mimeType: string; data: string }): Promise<{ courseName: string, day: number, start: string, end: string, room: string }[]> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: {
        parts: [
          { inlineData: { mimeType: filePart.mimeType, data: filePart.data } },
          { text: `Analyze this image or PDF of a weekly class schedule. 
          
          It is likely a GRID/TABLE.
          - Columns are usually Days (Lunes...Viernes).
          - Rows are usually Time Blocks.
          - Cells contain Subject Names.
          
          TASK:
          Iterate through every cell. If a cell has a Subject Name, extract it along with the Time (from the row) and Day (from the column).
          
          Return JSON with a list of 'classes'.
          - dayOfWeek: Integer (1=Monday... 7=Sunday).
          - startTime: "HH:mm" (24h).
          - endTime: "HH:mm" (24h).
          - courseName: The subject text.
          ` }
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            type: { type: Type.STRING, enum: ['schedule'] },
            classes: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  courseName: { type: Type.STRING },
                  dayOfWeek: { type: Type.INTEGER, description: "1=Monday to 7=Sunday" },
                  startTime: { type: Type.STRING },
                  endTime: { type: Type.STRING },
                  room: { type: Type.STRING }
                }
              }
            }
          }
        }
      }
    });

    const text = response.text;
    if (!text) throw new Error("No data returned from AI");
    
    const rawData = JSON.parse(cleanJsonString(text)) as ExtractedScheduleData;
    return normalizeScheduleData(rawData);

  } catch (error) {
    console.error("Gemini Schedule Analysis Error:", error);
    throw error;
  }
};