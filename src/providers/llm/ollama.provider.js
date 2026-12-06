
import { aiConfig } from "../../config/ai.config.js";

const OLLAMA_BASE_URL = aiConfig.providers.ollama.baseUrl;
const LLM_MODEL = aiConfig.llm.model;

export async function generateText({ systemPrompt, userPrompt }) {
  if (!systemPrompt || typeof systemPrompt !== "string") {
    throw new Error("System prompt is required");
  }

  if (!userPrompt || typeof userPrompt !== "string") {
    throw new Error("User prompt is required");
  }

  try {
    const response = await fetch(`${OLLAMA_BASE_URL}/api/chat`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: LLM_MODEL,
        messages: [
          {
            role: "system",
            content: systemPrompt,
          },
          {
            role: "user",
            content: userPrompt,
          },
        ],
        stream: false,
      }),
    });

    if (!response.ok) {
      const errorBody = await response.text();

      throw new Error(
        `Ollama API error (${response.status}): ${errorBody}`
      );
    }

    const data = await response.json();
    const answer = data.message?.content;

    if (!answer) {
      throw new Error("LLM returned an empty response");
    }

    return answer;
  } catch (error) {
    throw new Error(`Ollama generation failed: ${error.message}`);
  }
}
