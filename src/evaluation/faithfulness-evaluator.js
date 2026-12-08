
import { generateText } from "../providers/llm/llm.factory.js";

export async function evaluateFaithfulness(answer, retrievedChunks) {
  if (typeof answer !== "string" || !answer.trim()) {
    throw new Error("Answer must be a non-empty string");
  }

  if (!Array.isArray(retrievedChunks) || retrievedChunks.length === 0) {
    throw new Error("Retrieved chunks must be a non-empty array");
  }

  const context = retrievedChunks
    .map(chunk => {
      if (typeof chunk.content !== "string" || !chunk.content.trim()) {
        throw new Error("Retrieved chunks must have valid content");
      }

      return chunk.content;
    })
    .join("\n\n");

  const systemPrompt = `
You are a strict faithfulness evaluator for a RAG system.

Your task is to identify every factual claim in the generated answer
and determine whether the retrieved context supports it.

Rules:

1. Extract every individual factual claim.
2. Break sentences containing multiple factual claims into separate claims.
3. Evaluate claims ONLY against the retrieved context.
4. Do not use your general knowledge.
5. A claim is "supported" if the context provides sufficient evidence.
6. A claim is "unsupported" if the context provides no evidence
   or contradicts the claim.
7. A claim is "uncertain" if the evidence is incomplete or ambiguous.
8. Do not assume that a claim is true because it sounds reasonable.
9. Do not generalize beyond what the context establishes.
10. Do not omit factual claims.

Return ONLY valid JSON in this format:

{
  "claims": [
    {
      "claim": "Individual factual claim",
      "status": "supported",
      "reason": "Explanation based on retrieved context"
    }
  ]
}

Allowed statuses: supported, unsupported, uncertain.
`;

  const userPrompt = `
GENERATED ANSWER:
${answer}

RETRIEVED CONTEXT:
${context}

Extract and evaluate every factual claim in the answer.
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
          `Invalid faithfulness result at claim ${index + 1}`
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
      `Faithfulness evaluation failed: ${error.message}`
    );
  }
}
