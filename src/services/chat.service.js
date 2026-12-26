
import { performance } from "node:perf_hooks";

import { retrieveRelevantChunks } from "./retrieval.service.js";
import { buildRagPrompt } from "./prompt.service.js";
import { generateAnswer } from "./generation.service.js";

import { validateCitations } from "../utils/citation-validator.js";
import { verifyCitations } from "./citation-verification.service.js";
import { aiConfig } from "../config/ai.config.js";

export async function chat(
  question,
  topK = 3,
  filters = {},
  options = {}
) {
  const totalStart = performance.now();
  const timings = {};

  const { includeRetrievedChunks = false } = options;

  // 1. Retrieval: embedding + vector search.
  let start = performance.now();

  const retrievedChunks = await retrieveRelevantChunks(
    question,
    topK,
    filters
  );

  timings.retrievalMs = performance.now() - start;

  // 2. Handle empty retrieval.
  if (retrievedChunks.length === 0) {
    timings.totalMs = performance.now() - totalStart;

    console.log("Chat performance:", {
      ...timings,
      retrievedChunks: 0,
    });

    return {
      answer:
        "I could not find relevant information in the available documents.",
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
      ...(includeRetrievedChunks
        ? { retrievedChunks: [] }
        : {}),
    };
  }

  // 3. Construct context.
  start = performance.now();

  const { context } = buildRagPrompt(
    question,
    retrievedChunks
  );

  timings.promptMs = performance.now() - start;

  // 4. Generate answer.
  start = performance.now();

  const answer = await generateAnswer({
    question,
    context,
  });

  timings.generationMs = performance.now() - start;

  // 5. Structural citation validation.
  start = performance.now();

  const citationValidation = validateCitations(
    answer,
    retrievedChunks
  );

  timings.structuralValidationMs =
    performance.now() - start;

  // 6. Semantic citation verification.
  start = performance.now();

  const semanticCitationVerification = aiConfig.features.semanticVerification
    ? await verifyCitations(answer, retrievedChunks)
    : { isValid: null, skipped: true, reason: "Semantic verification disabled" };

  timings.semanticVerificationMs = performance.now() - start;

  // 7. Prepare source metadata.
  const sources = retrievedChunks.map((chunk) => ({
    documentId: chunk.documentId,
    documentTitle: chunk.documentTitle,
    chunkIndex: chunk.chunkIndex,
    score: chunk.score,
  }));

  timings.totalMs = performance.now() - totalStart;

  console.log("Chat performance:", {
    ...timings,
    retrievedChunks: retrievedChunks.length,
  });

  // 8. Return complete RAG response.
  return {
    answer,
    sources,
    citationValidation,
    semanticCitationVerification,
    ...(includeRetrievedChunks
      ? { retrievedChunks }
      : {}),
  };
}
