
import { retrieveRelevantChunks } from "./retrieval.service.js";
import { buildRagPrompt } from "./prompt.service.js";
import { generateAnswer } from "./generation.service.js";
import { validateCitations } from "../utils/citation-validator.js";

export async function chat(question, topK = 3, filters = {}) {
  // 1. Retrieve relevant chunks
  const retrievedChunks = await retrieveRelevantChunks(question, topK, filters);

  if (retrievedChunks.length === 0) {
    return {
      answer: "I could not find relevant information in the available documents.",
      sources: [],
      citationValidation: {
        isValid: true,
        invalidCitations: [],
        totalCitations: 0,
      },
    };
  }

  // 2. Construct the context and prompt input
  const { context } = buildRagPrompt(question, retrievedChunks);

  // 3. Generate an answer using the LLM
  const answer = await generateAnswer({
    question,
    context,
  });

  // 4. Validate citation references
  const citationValidation = validateCitations(
    answer,
    retrievedChunks
  );

  // 5. Prepare source metadata
  const sources = retrievedChunks.map((chunk) => ({
    documentId: chunk.documentId,
    documentTitle: chunk.documentTitle,
    chunkIndex: chunk.chunkIndex,
    score: chunk.score,
  }));

  // 6. Return answer, sources, and citation validation
  return {
    answer,
    sources,
    citationValidation
  };
}
