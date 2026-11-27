const { GoogleGenAI } = require("@google/genai");

// =====================================================
// INITIALIZE GEMINI CLIENT (only if key is present)
// =====================================================

const apiKey = process.env.GEMINI_API_KEY;

const ai = apiKey ? new GoogleGenAI({ apiKey }) : null;

const isGeminiConfigured = () => Boolean(ai);

// =====================================================
// ASK GEMINI FOR STRICT JSON OUTPUT
// =====================================================
// Throws on any failure so callers can fall back safely.

const askGeminiJSON = async (prompt) => {
  if (!ai) {
    throw new Error("GEMINI_API_KEY is not configured");
  }

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
    },
  });

  const text = response.text || "";

  if (!text) {
    throw new Error("Empty response from Gemini");
  }

  // Safety net in case the model wraps JSON in ```json fences anyway
  const cleaned = text
    .replace(/```json/gi, "")
    .replace(/```/g, "")
    .trim();

  return JSON.parse(cleaned);
};

module.exports = {
  askGeminiJSON,
  isGeminiConfigured,
};