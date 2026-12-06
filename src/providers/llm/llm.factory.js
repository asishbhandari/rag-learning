
import { aiConfig } from "../../config/ai.config.js";
import { generateText as ollamaGenerateText } from "./ollama.provider.js";

const providers = {
  ollama: {
    generateText: ollamaGenerateText,
  },
};

const selectedProvider = providers[aiConfig.llm.provider];

if (!selectedProvider) {
  throw new Error(
    `Unsupported LLM provider: ${aiConfig.llm.provider}. ` +
    `Supported providers: ${Object.keys(providers).join(", ")}`
  );
}

console.log(`LLM provider selected: ${aiConfig.llm.provider}`);

export const generateText = selectedProvider.generateText;
