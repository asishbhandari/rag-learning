
import "dotenv/config";

export const aiConfig = {
  llm: {
    provider: (process.env.LLM_PROVIDER || "ollama").toLowerCase(),
    model: process.env.LLM_MODEL || "qwen2.5:3b",
  },

  embedding: {
    provider: (process.env.EMBEDDING_PROVIDER || "ollama").toLowerCase(),
    model: process.env.EMBEDDING_MODEL || "nomic-embed-text",
  },

  providers: {
    ollama: {
      baseUrl: process.env.OLLAMA_BASE_URL || "http://localhost:11434",
    },

    openai: {
      apiKey: process.env.OPENAI_API_KEY,
    },

    gemini: {
      apiKey: process.env.GEMINI_API_KEY,
    },

    claude: {
      apiKey: process.env.ANTHROPIC_API_KEY,
    },
  },
};
