
import { retrieveRelevantChunks } from "./retrieval.service.js";
import { buildRagPrompt } from "./prompt.service.js";
import { generateAnswer } from "./generation.service.js";

import { validateCitations } from "../utils/citation-validator.js";
import { verifyCitations } from "./citation-verification.service.js";

export async function chat(question, topK = 3, filters = {}) {
  // 1. Retrieve relevant chunks
  const retrievedChunks = await retrieveRelevantChunks(
    question,
    topK,
    filters
  );

  if (retrievedChunks.length === 0) {
    return {
      answer: "I could not find relevant information in the available documents.",
      sources: [],
      citationValidation: {
        isValid: true,
        invalidCitations: [],
        totalCitations: 0,
      },
      semanticCitationVerification: {
        isValid: true,
        claims: [],
      },
    };
  }

  // 2. Construct context
  const { context } = buildRagPrompt(question, retrievedChunks);

  // 3. Generate answer
  const answer = await generateAnswer({
    question,
    context,
  });

  // 4. Validate citation references
  const citationValidation = validateCitations(
    answer,
    retrievedChunks
  );

  // 5. Verify semantic support
  const semanticCitationVerification = await verifyCitations(
    answer,
    retrievedChunks
  );

  // 6. Prepare source metadata
  const sources = retrievedChunks.map(chunk => ({
    documentId: chunk.documentId,
    documentTitle: chunk.documentTitle,
    chunkIndex: chunk.chunkIndex,
    score: chunk.score,
  }));

  // 7. Return complete RAG response
  return {
    answer,
    sources,
    citationValidation,
    semanticCitationVerification,
  };
}
