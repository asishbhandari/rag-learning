
import "dotenv/config";

const num = (value, fallback) => {
  const n = Number.parseInt(value ?? "", 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
};

export const aiConfig = {
  llm: {
    provider: (process.env.LLM_PROVIDER || "ollama").toLowerCase(),
    baseUrl: process.env.LLM_BASE_URL || "http://localhost:11434/v1",
    apiKey: process.env.LLM_API_KEY || "",
    model: process.env.LLM_MODEL || "qwen2.5:3b",
    temperature: Number(process.env.LLM_TEMPERATURE ?? 0.1),
    timeoutMs: num(process.env.LLM_TIMEOUT_MS, 60_000),
    fallback: process.env.LLM_FALLBACK_BASE_URL
      ? {
          baseUrl: process.env.LLM_FALLBACK_BASE_URL,
          apiKey: process.env.LLM_FALLBACK_API_KEY || "",
          model: process.env.LLM_FALLBACK_MODEL,
        }
      : null,
  },

  embedding: {
    provider: (process.env.EMBEDDING_PROVIDER || "ollama").toLowerCase(),
    baseUrl: process.env.EMBEDDING_BASE_URL || "http://localhost:11434/v1",
    apiKey: process.env.EMBEDDING_API_KEY || "",
    model: process.env.EMBEDDING_MODEL || "nomic-embed-text",
    dimensions: num(process.env.EMBEDDING_DIMENSIONS, 768), // must match model AND collection
    batchSize: num(process.env.EMBEDDING_BATCH_SIZE, 32),
    timeoutMs: num(process.env.EMBEDDING_TIMEOUT_MS, 60_000),
  },

  providers: {
    ollama: {
      baseUrl: (process.env.OLLAMA_BASE_URL || "http://localhost:11434").replace(/\/v1\/?$/, ""),
    },
  },

  features: {
    semanticVerification: process.env.ENABLE_SEMANTIC_VERIFICATION !== "false",
  },
};

export const appConfig = {
  corsOrigins: (process.env.CORS_ORIGINS || "http://localhost:5173")
    .split(",").map((s) => s.trim()).filter(Boolean),
  maxUploadMb: num(process.env.MAX_UPLOAD_MB, 5),
  maxChunksPerDocument: num(process.env.MAX_CHUNKS_PER_DOCUMENT, 200),
  maxDocumentsPerSession: num(process.env.MAX_DOCUMENTS_PER_SESSION, 5),
  documentTtlHours: num(process.env.DOCUMENT_TTL_HOURS, 24),
};

export const vectorConfig = {
  database: (process.env.VECTOR_DATABASE || "qdrant").toLowerCase(),
  qdrant: {
    url: (process.env.QDRANT_URL || "http://localhost:6333").replace(/\/$/, ""),
    apiKey: process.env.QDRANT_API_KEY || "",
    collection: process.env.QDRANT_COLLECTION || "rag_document_chunks",
  },
};