
import { generateEmbedding } from "./embedding.service.js";
import { cosineSimilarity } from "../utils/cosineSimilarity.js";

export async function retrieveRelevantChunks(
  question,
  vectorRepository,
  topK = 3
) {
  // 1. Convert question into vector
  const queryEmbedding = await generateEmbedding(question);

  // 2. Get all stored chunks
  const chunks = await vectorRepository.getAllChunks();

  // 3. Calculate similarity score for every chunk
  const scoredChunks = chunks.map(chunk => ({
    ...chunk,
    score: cosineSimilarity(queryEmbedding, chunk.embedding)
  }));

  // 4. Sort from most relevant to least relevant
  scoredChunks.sort((a, b) => b.score - a.score);

  // 5. Return top K chunks
  return scoredChunks.slice(0, topK);
}
