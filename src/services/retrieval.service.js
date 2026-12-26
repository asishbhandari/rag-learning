
// import { searchSimilarChunks } from "../repositories/postgres.repository.js";
// import { searchSimilarChunks } from "../repositories/qdrant.repository.js";
import { searchSimilarChunks } from "../repositories/vector.repository.js";
import { generateEmbedding } from "./embedding.service.js";
// import { cosineSimilarity } from "../utils/cosineSimilarity.js";
// import { getAllChunks } from "../repositories/memory.repository.js";
import { performance } from "node:perf_hooks";

export async function retrieveRelevantChunks(query, topK=3, filters = {}) {

  if (typeof query !== "string" || !query.trim()) {
    throw new Error("Query must be a non-empty string");
  }

  if (!Number.isInteger(topK) || topK <= 0) {
    throw new Error("topK must be a positive integer");
  }

  if (
    filters === null ||
    typeof filters !== "object" ||
    Array.isArray(filters)
  ) {
    throw new Error("Filters must be an object");
  }
  const timings = {};

  // 1. Convert question into vector
  let start = performance.now();
  const queryEmbedding = await generateEmbedding(query);
  timings.queryEmbeddingMs = performance.now() - start;

  // 2. Perform filtered vector similarity search
  start = performance.now();
  const chunks = await searchSimilarChunks(
    queryEmbedding,
    topK,
    filters
  );

  timings.vectorSearchMs = performance.now() - start;

  console.log("Retrieval performance:", {
    ...timings,
    totalMs:
      timings.queryEmbeddingMs + timings.vectorSearchMs,
    retrievedChunks: chunks.length,
  });

  return chunks;

  // 2. Get all stored chunks this is for the manual cosine test and get the data from in memory data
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
}
