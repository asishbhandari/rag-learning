
import { aiConfig } from "../../config/ai.config.js";

const OLLAMA_BASE_URL = aiConfig.providers.ollama.baseUrl;
const EMBEDDING_MODEL = aiConfig.embedding.model;

// Generate embeddings for one or multiple texts.
export async function generateEmbeddings(texts) {
  if (!Array.isArray(texts) || texts.length === 0) {
    throw new Error("Texts must be a non-empty array");
  }

  if (texts.some(text => typeof text !== "string" || !text.trim())) {
    throw new Error("Every text must be a non-empty string");
  }

  try {
    const response = await fetch(`${OLLAMA_BASE_URL}/api/embed`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: EMBEDDING_MODEL,
        input: texts,
      }),
    });

    if (!response.ok) {
      const errorBody = await response.text();
      throw new Error(
        `Ollama API error (${response.status}): ${errorBody}`
      );
    }

    const data = await response.json();
    const embeddings = data.embeddings;

    if (
      !Array.isArray(embeddings) ||
      embeddings.length !== texts.length ||
      embeddings.some(
        embedding =>
          !Array.isArray(embedding) || embedding.length === 0
      )
    ) {
      throw new Error("Ollama returned invalid embeddings");
    }

    return embeddings;

  } catch (error) {
    throw new Error(`Ollama embedding generation failed: ${error.message}`);
  }
}

// Generate an embedding for a single text.
export async function generateEmbedding(text) {
  if (typeof text !== "string" || !text.trim()) {
    throw new Error("Text must be a non-empty string");
  }

  const embeddings = await generateEmbeddings([text]);

  return embeddings[0];
}
