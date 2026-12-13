
import { retrieveRelevantChunks } from "./retrieval.service.js";
import { buildRagPrompt } from "./prompt.service.js";
import { generateAnswer } from "./generation.service.js";

import { validateCitations } from "../utils/citation-validator.js";
import { verifyCitations } from "./citation-verification.service.js";

export async function chat(question, topK = 3, filters = {}, options = {}) {
  const { includeRetrievedChunks = false } = options;

  // 1. Retrieve relevant chunks
  const retrievedChunks = await retrieveRelevantChunks(
    question,
    topK,
    filters
  );

  // 2. Handle empty retrieval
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
        coverage: {
          totalClaims: 0,
          supportedClaims: 0,
          unsupportedClaims: 0,
          uncertainClaims: 0,
        },
        claims: [],
      },
      ...(includeRetrievedChunks ? { retrievedChunks: [] } : {}),
    };
  }

  // 3. Construct context
  const { context } = buildRagPrompt(question, retrievedChunks);

  // 4. Generate answer
  const answer = await generateAnswer({
    question,
    context,
  });

  // 5. Validate citation references
  const citationValidation = validateCitations(
    answer,
    retrievedChunks
  );

  // 6. Verify semantic support
  const semanticCitationVerification = await verifyCitations(
    answer,
    retrievedChunks
  );

  // 7. Prepare source metadata
  const sources = retrievedChunks.map(chunk => ({
    documentId: chunk.documentId,
    documentTitle: chunk.documentTitle,
    chunkIndex: chunk.chunkIndex,
    score: chunk.score,
  }));

  // 8. Return complete RAG response
  return {
    answer,
    sources,
    citationValidation,
    semanticCitationVerification,

    // Expose full chunks only when explicitly requested.
    ...(includeRetrievedChunks ? { retrievedChunks } : {}),
  };
}
