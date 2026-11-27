// =====================================================
// SMALL OPENAI HELPER
// One place for the client, model name, JSON parsing
// =====================================================

const OpenAIModule = require("openai");

const OpenAI = OpenAIModule.default || OpenAIModule;

let client = null;

const getClient = () => {
  if (!process.env.OPENAI_API_KEY) {
    return null;
  }

  if (!client) {
    client = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
      timeout: 60000,
      maxRetries: 1,
    });
  }

  return client;
};

const parseJSON = (raw) => {
  const text = String(raw || "")
    .replace(/```json/gi, "")
    .replace(/```/g, "")
    .trim();

  try {
    return JSON.parse(text);
  } catch (error) {
    // Last resort: grab the first {...} block
    const start = text.indexOf("{");
    const end = text.lastIndexOf("}");

    if (start !== -1 && end > start) {
      return JSON.parse(text.slice(start, end + 1));
    }

    throw new Error("AI did not return valid JSON");
  }
};

// Sends a system + user prompt and returns parsed JSON.
// Throws on any failure - callers must catch and use a fallback.
const callJSON = async ({ system, user, temperature = 0.2 }) => {
  const openai = getClient();

  if (!openai) {
    throw new Error("OPENAI_API_KEY is not set in server/.env");
  }

  // Set OPENAI_MODEL in server/.env to change the model
  const model = process.env.OPENAI_MODEL || "gpt-4o-mini";

  const request = {
    model,
    messages: [
      { role: "system", content: system },
      { role: "user", content: user },
    ],
    response_format: { type: "json_object" },
  };

  // Reasoning models (gpt-5, o-series) reject a custom temperature
  if (/^gpt-4/i.test(model)) {
    request.temperature = temperature;
  }

  const completion = await openai.chat.completions.create(request);

  const content = completion.choices?.[0]?.message?.content;

  return parseJSON(content);
};

module.exports = {
  callJSON,
};