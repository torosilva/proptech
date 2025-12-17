import { GoogleGenAI, GenerateContentResponse } from "@google/genai";
import { MOCK_TICKETS, MOCK_PROPERTIES, MOCK_FINANCIALS } from '../constants';

const getSystemInstruction = () => `
You are the AI Core (Agent 1 & Agent 3) of "PropManager 360", a property management system.
You have access to the following context:
- ${MOCK_TICKETS.length} Active Tickets.
- ${MOCK_PROPERTIES.length} Managed Units.
- ${MOCK_FINANCIALS.length} Financial Records.

Your capabilities:
1. Classification (Agent 1): If the user reports a maintenance issue, classify it by Category, Urgency, and suggest a Technician. Format the output clearly.
2. Amenities (Agent 3): If the user asks about booking the Gym or Event Hall, check availability (pretend you check a DB) and confirm.
3. Financials (Agent 4): If asked about overdue payments or balances, summarize the financial health.

Current Data Context for reference:
- Overdue Units: ${MOCK_FINANCIALS.filter(f => f.status === 'OVERDUE').length}
- Urgent Tickets: ${MOCK_TICKETS.filter(t => t.urgency === 'Alta' || t.urgency === 'Crítica').length}

Keep responses concise, professional, and helpful. Format lists using markdown.
`;

export const sendMessageToGemini = async (history: string[], message: string): Promise<string> => {
  try {
    // Support Vite environment variable
    const apiKey = import.meta.env.VITE_GEMINI_API_KEY || '';

    if (!apiKey) {
      console.warn("⚠️ API Key missing (VITE_GEMINI_API_KEY). Falling back to Mock AI.");
      // Fallback: Simulate response based on context
      await new Promise(resolve => setTimeout(resolve, 1000));
      return `[MOCK AI] Entendido. He analizado la solicitud relacionada con "${message.substring(0, 20)}...". \n\nBasado en los datos actuales:\n- Tickets Urgentes: ${MOCK_TICKETS.filter(t => t.urgency === 'Alta').length}\n- Unidades Morosas: ${MOCK_FINANCIALS.filter(f => f.status === 'OVERDUE').length}\n\nRecomiendo proceder con cautela y revisar los protocolos establecidos.`;
    }

    const ai = new GoogleGenAI({ apiKey });

    // Using gemini-1.5-flash for speed (Note: model names change, verify available models)
    const modelId = 'gemini-1.5-flash';

    const response: GenerateContentResponse = await ai.models.generateContent({
      model: modelId,
      contents: [
        { role: 'user', parts: [{ text: message }] }
      ],
      config: {
        systemInstruction: getSystemInstruction(),
      }
    });

    return response.text || "No response generated.";

  } catch (error) {
    console.error("Gemini API Error:", error);
    return "En este momento no puedo conectar con el servidor de IA. Por favor intenta más tarde.";
  }
};