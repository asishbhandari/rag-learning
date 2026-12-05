
// import { searchSimilarChunks } from "../repositories/postgres.repository.js";
// import { searchSimilarChunks } from "../repositories/qdrant.repository.js";
import { searchSimilarChunks } from "../repositories/vector.repository.js";
import { generateEmbedding } from "./embedding.service.js";
// import { cosineSimilarity } from "../utils/cosineSimilarity.js";
// import { getAllChunks } from "../repositories/memory.repository.js";

export async function retrieveRelevantChunks(query, topK=3) {

  if (typeof query !== "string" || !query.trim()) {
    throw new Error("Query must be a non-empty string");
  }

  if (!Number.isInteger(topK) || topK <= 0) {
    throw new Error("topK must be a positive integer");
  }

  // 1. Convert question into vector
  const queryEmbedding = await generateEmbedding(query);

  // 2. Get all stored chunks
  // const chunks = getAllChunks();

  // if (chunks.length === 0) {
  //   return [];
  // }

  // // 3. Calculate similarity score for every chunk
  // const scoredChunks = chunks.map(chunk => ({
  //   ...chunk,
  //   score: cosineSimilarity(queryEmbedding, chunk.embedding)
  // }));

  // // 4. Sort from most relevant to least relevant
  // scoredChunks.sort((a, b) => b.score - a.score);

  // // 5. Return top K chunks
  // return scoredChunks.slice(0, topK);

  return searchSimilarChunks(queryEmbedding, topK);
}
