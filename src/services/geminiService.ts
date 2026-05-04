import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export interface GeneratedActivity {
  id: string;
  title: string;
  word: string;
  syllables: string;
  points: number;
  hint: string;
  pronunciationTip: string;
  instruction: string;
  image?: string;
  options?: string[]; // For Level 2 (Medium)
  displayChallenge?: string; // For Level 3 (Hard)
}

const activitySchema = {
  type: Type.ARRAY,
  items: {
    type: Type.OBJECT,
    properties: {
      id: { type: Type.STRING },
      title: { type: Type.STRING },
      word: { type: Type.STRING },
      syllables: { type: Type.STRING },
      points: { type: Type.INTEGER },
      hint: { type: Type.STRING },
      pronunciationTip: { type: Type.STRING },
      instruction: { type: Type.STRING },
      image: { type: Type.STRING, description: "Un solo emoji que represente la palabra" },
      options: { 
        type: Type.ARRAY, 
        items: { type: Type.STRING },
        description: "Solo para nivel medium, 3 opciones de palabras adicionales"
      },
      displayChallenge: { 
        type: Type.STRING, 
        description: "Solo para nivel hard, palabra con letras faltantes usando guiones bajos, ej: MA_IP_SA"
      }
    },
    required: ["id", "title", "word", "syllables", "points", "hint", "pronunciationTip", "instruction", "image"]
  }
};

export async function generateSessionActivities(
  difficulty: 'easy' | 'medium' | 'hard', 
  count: number = 5,
  previousWords: string[] = []
): Promise<GeneratedActivity[]> {
  const difficultyDesc = {
    easy: "Nivel Inicial (4-5 años): Enfoque en vocales y palabras bisílabas simples (CV+CV) como 'mesa', 'pato', 'luna'. Repetición directa.",
    medium: "Nivel Intermedio (5-6 años): Palabras de 2-3 sílabas con fonemas más variados. Identificación visual de objetos cotidianos.",
    hard: "Nivel Avanzado (6-8 años): Palabras con fonemas complejos (RR, L, D al final) o grupos consonánticos (TR, PL, BR) como 'tren', 'plátano', 'perro', 'mariposa'. Enfoque en completar letras faltantes."
  };

  const forbiddenWordsStr = previousWords.length > 0 
    ? `\nREGLA CRÍTICA: NO USES NINGUNA DE ESTAS PALABRAS (ya se usaron recientemente): ${previousWords.join(', ')}.` 
    : "";

  const systemInstruction = `Actúa como un logopeda pediátrico experto. 
  Genera ${count} actividades para un niño de 4 a 8 años con dificultades de habla, nivel: ${difficulty}.
  ${difficultyDesc[difficulty]}.
  ${forbiddenWordsStr}

  REGLAS DE VOCABULARIO:
  1. Usa palabras que un niño de esa edad conozca perfectamente.
  2. Evita conceptos abstractos. Solo objetos, animales o acciones visibles.
  3. Para 'hard', usa palabras que tengan sonidos que suelen costar (R, RR, grupos con L o R como 'globo' o 'fresa').
  4. 'image' debe ser un emoji que el niño reconozca al instante. Incluye SIEMPRE un emoji en 'image' para todos los niveles.
  5. 'syllables' debe estar dividido claramente: 'pe... rro'.
  6. 'instruction' debe ser muy dulce y motivadora. NUNCA incluyas guiones bajos (_) ni símbolos técnicos en este campo. Si quieres referirte a una palabra incompleta, di simplemente "esta palabra" o su nombre real.
  7. Para 'medium', genera 3 opciones adicionales de palabras en 'options'.`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: "Genera las actividades ahora.",
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: activitySchema,
      },
    });

    const jsonStr = response.text || "[]";
    const activities = JSON.parse(jsonStr);
    
    return activities.map((a: any, index: number) => ({
      ...a,
      id: `ai-${difficulty}-${Date.now()}-${index}`,
      points: a.points || (difficulty === 'easy' ? 10 : difficulty === 'medium' ? 30 : 50)
    }));
  } catch (error) {
    console.error("Error generating activities with Gemini:", error);
    return [];
  }
}
