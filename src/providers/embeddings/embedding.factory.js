import { aiConfig } from "../../config/ai.config.js";
import { createOpenAICompatibleEmbedder } from "./openai-compatible.provider.js";
import * as mock from "./mock.provider.js";

const { embedding } = aiConfig;
const OPENAI_COMPATIBLE = ["ollama", "cloudflare", "gemini", "openai-compatible"];

function build() {
  if (embedding.provider === "mock") return mock;
  if (OPENAI_COMPATIBLE.includes(embedding.provider)) {
    return createOpenAICompatibleEmbedder({ ...embedding, name: embedding.provider });
  }
  throw new Error(`Unsupported embedding provider: ${embedding.provider}. Supported: mock, ${OPENAI_COMPATIBLE.join(", ")}`);
}

const selected = build();
console.log(`Embedding provider selected: ${embedding.provider} (${embedding.model}, ${embedding.dimensions} dims)`);

export const generateEmbedding = selected.generateEmbedding;
export const generateEmbeddings = selected.generateEmbeddings;