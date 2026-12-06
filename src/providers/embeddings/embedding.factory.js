
import { aiConfig } from "../../config/ai.config.js";
import {
  generateEmbedding as ollamaGenerateEmbedding,
  generateEmbeddings as ollamaGenerateEmbeddings,
} from "./ollama.provider.js";

const providers = {
  ollama: {
    generateEmbedding: ollamaGenerateEmbedding,
    generateEmbeddings: ollamaGenerateEmbeddings,
  },
};

const selectedProvider = providers[aiConfig.embedding.provider];

if (!selectedProvider) {
  throw new Error(
    `Unsupported embedding provider: ${aiConfig.embedding.provider}. ` +
    `Supported providers: ${Object.keys(providers).join(", ")}`
  );
}

console.log(
  `Embedding provider selected: ${aiConfig.embedding.provider}`
);

export const generateEmbedding = selectedProvider.generateEmbedding;
export const generateEmbeddings = selectedProvider.generateEmbeddings;
