
import { retrieveRelevantChunks } from "./retrieval.service.js";
import { buildRagPrompt } from "./prompt.service.js";
import { generateAnswer } from "./generation.service.js";

export async function chat(question, topK = 3, filters = {}) {
  // 1. Retrieve relevant chunks
  const retrievedChunks = await retrieveRelevantChunks(question, topK, filters);

  if (retrievedChunks.length === 0) {
    return {
      answer: "I could not find relevant information in the available documents.",
      sources: [],
    };
  }

  // 2. Construct the context and prompt input
  const { context } = buildRagPrompt(question, retrievedChunks);

  // 3. Generate an answer using the LLM
  const answer = await generateAnswer({
    question,
    context,
  });

  // 4. Return answer along with its sources
  const sources = retrievedChunks.map((chunk) => ({
    documentId: chunk.documentId,
    documentTitle: chunk.documentTitle,
    chunkIndex: chunk.chunkIndex,
    score: chunk.score,
  }));

  return {
    answer,
    sources,
  };
}
