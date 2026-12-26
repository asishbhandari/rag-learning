import { aiConfig } from "../../config/ai.config.js";
import { createOpenAICompatibleLlm } from "./openai-compatible.provider.js";
import { generateText as mockGenerateText } from "./mock.provider.js";

const { llm } = aiConfig;
const OPENAI_COMPATIBLE = ["ollama", "groq", "openrouter", "cerebras", "mistral", "gemini", "openai-compatible"];

function buildPrimary() {
  if (llm.provider === "mock") return mockGenerateText;
  if (OPENAI_COMPATIBLE.includes(llm.provider)) return createOpenAICompatibleLlm({ ...llm, name: llm.provider });
  throw new Error(`Unsupported LLM provider: ${llm.provider}. Supported: mock, ${OPENAI_COMPATIBLE.join(", ")}`);
}

const primary = buildPrimary();
const fallback = llm.fallback?.model
  ? createOpenAICompatibleLlm({ ...llm.fallback, temperature: llm.temperature, timeoutMs: llm.timeoutMs, name: "fallback-llm" })
  : null;

console.log(`LLM provider selected: ${llm.provider} (${llm.model})${fallback ? ` + fallback ${llm.fallback.model}` : ""}`);

export async function generateText(prompts) {
  try {
    return await primary(prompts);
  } catch (error) {
    if (fallback && error.retryable) {
      console.warn(`Primary LLM failed (${error.message}); using fallback`);
      return fallback(prompts);
    }
    throw error;
  }
}