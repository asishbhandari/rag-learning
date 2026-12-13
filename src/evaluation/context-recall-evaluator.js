
import { generateText } from "../providers/llm/llm.factory.js";

export async function evaluateContextRecall(referenceAnswer, retrievedChunks) {
  if (
    typeof referenceAnswer !== "string" ||
    !referenceAnswer.trim()
  ) {
    throw new Error("Reference answer must be a non-empty string");
  }

  if (!Array.isArray(retrievedChunks) || retrievedChunks.length === 0) {
    throw new Error("Retrieved chunks must be a non-empty array");
  }

  const context = retrievedChunks.map((chunk, index) => {
    if (typeof chunk.content !== "string" || !chunk.content.trim()) {
      throw new Error(`Invalid content in chunk ${index + 1}`);
    }

    return `[Chunk ${index + 1}]\n${chunk.content}`;
  }).join("\n\n");

  const systemPrompt = `
You are a strict context recall evaluator for a RAG system.

Your task is to determine whether the retrieved context contains
the information required by the reference answer.

Rules:

1. Break the reference answer into individual factual claims.
2. Evaluate every factual claim independently.
3. A claim is supported if the retrieved context contains sufficient
   evidence for it.
4. A claim is unsupported if the context does not contain the required
   information.
5. A claim is uncertain if the evidence is ambiguous or incomplete.
6. Do not use external knowledge.
7. Do not assume that information exists in the context.
8. Do not omit reference answer claims.

CLAIM EXTRACTION RULES:
1. Extract every distinct factual claim from the reference answer.
2. Do not skip the first sentence or any claim because it seems obvious.
3. Split compound sentences into separate atomic claims.
4. Preserve the original meaning of every claim.
5. Do not add claims that are not present in the reference answer.
6. Return one claim for each distinct factual statement.

CLASSIFICATION RULES:
- supported: The retrieved context explicitly supports the claim.
- unsupported: The retrieved context does not contain evidence for the claim.
- uncertain: The context contains partially relevant or ambiguous evidence.
Do not use uncertain simply because a claim is absent from the context.

Return ONLY valid JSON in this format:

{
  "claims": [
    {
      "claim": "Individual reference claim",
      "status": "supported",
      "reason": "Explanation based on retrieved context"
    }
  ]
}

Allowed statuses: supported, unsupported, uncertain.
`;

  const userPrompt = `
REFERENCE ANSWER:
${referenceAnswer}

RETRIEVED CONTEXT:
${context}

Determine whether the retrieved context contains evidence
for every factual claim in the reference answer.

Return only the requested JSON.
`;

  try {
    const response = await generateText({
      systemPrompt,
      userPrompt,
    });

    const cleanedResponse = response
      .trim()
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/, "");

    const parsedResult = JSON.parse(cleanedResponse);

    if (
      !Array.isArray(parsedResult.claims) ||
      parsedResult.claims.length === 0
    ) {
      throw new Error("LLM returned an empty or invalid claims array");
    }

    const claims = parsedResult.claims.map((claim, index) => {
      if (
        typeof claim.claim !== "string" ||
        !claim.claim.trim() ||
        typeof claim.reason !== "string" ||
        !["supported", "unsupported", "uncertain"].includes(
          claim.status
        )
      ) {
        throw new Error(
          `Invalid context recall result at claim ${index + 1}`
        );
      }

      return claim;
    });

    const supportedClaims = claims.filter(
      claim => claim.status === "supported"
    ).length;

    const unsupportedClaims = claims.filter(
      claim => claim.status === "unsupported"
    ).length;

    const uncertainClaims = claims.filter(
      claim => claim.status === "uncertain"
    ).length;

    // Only supported claims count towards recall.
    const score = supportedClaims / claims.length;

    return {
      score: Number(score.toFixed(2)),
      totalClaims: claims.length,
      supportedClaims,
      unsupportedClaims,
      uncertainClaims,
      claims,
    };

  } catch (error) {
    throw new Error(
      `Context recall evaluation failed: ${error.message}`
    );
  }
}
