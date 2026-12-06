
import { generateText } from "../providers/llm/llm.factory.js";

export async function verifyCitations(answer, retrievedChunks) {
  if (typeof answer !== "string" || !answer.trim()) {
    throw new Error("Answer must be a non-empty string");
  }

  if (!Array.isArray(retrievedChunks) || retrievedChunks.length === 0) {
    throw new Error("Retrieved chunks must be a non-empty array");
  }

  // Assign source numbers to retrieved chunks.
  const sources = retrievedChunks.map((chunk, index) => {
    if (typeof chunk.content !== "string" || !chunk.content.trim()) {
      throw new Error(`Invalid content in retrieved source ${index + 1}`);
    }

    return {
      sourceNumber: index + 1,
      content: chunk.content,
    };
  });

  const sourceContext = sources
    .map(source =>
      `[Source ${source.sourceNumber}]\n${source.content}`
    )
    .join("\n\n");

  const systemPrompt = `
You are a strict factual claim verification system for a RAG application.

Your task is to identify and verify EVERY factual claim in the answer.

IMPORTANT RULES:

1. Extract every individual factual claim from the answer.
2. Do not skip claims simply because they have no citations.
3. Break sentences containing multiple factual statements into separate claims.
4. Compare each claim only against the provided source content.
5. Do not use your general knowledge.
6. A claim is "supported" only when the cited sources provide sufficient evidence.
7. A claim is "unsupported" when there is no supporting evidence or the sources contradict it.
8. A claim is "uncertain" when the available evidence is ambiguous or incomplete.
9. If a factual claim has no citation, classify it as "unsupported" and use an empty citations array.
10. Do not invent source numbers.
11. Preserve the source numbers from the original answer.
12. Do not treat explanations as supported merely because they sound reasonable.
13. Never generalize beyond what the sources explicitly support.

14. Pay special attention to absolute words such as:
    - every
    - all
    - always
    - never
    - guaranteed
    - completely

15. A source supporting a limited claim does not support a universal claim.
    For example:
    Source: "Indexes improve read performance."
    Claim: "Indexes improve every possible database query."

    This claim must be classified as unsupported or uncertain.

16. Do not interpret a narrow statement as proof of a broader statement.
    If the source does not establish the full scope of a claim,
    do not classify it as supported.

Return ONLY valid JSON using this structure:

{
  "claims": [
    {
      "claim": "Individual factual claim",
      "citations": [1],
      "status": "supported",
      "reason": "Explanation based on the source content"
    }
  ]
}

Allowed statuses:
- supported
- unsupported
- uncertain
`;

  const userPrompt = `
ANSWER:
${answer}

AVAILABLE SOURCE CONTENT:
${sourceContext}

Extract every factual claim and verify it against the cited sources.

Do not omit uncited factual claims.
Return only the requested JSON.
`;

  try {
    const response = await generateText({
      systemPrompt,
      userPrompt,
    });

    // Remove Markdown code fences if present.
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

    const validSourceNumbers = new Set(
      sources.map(source => source.sourceNumber)
    );

    const claims = parsedResult.claims.map((claim, index) => {
      if (
        typeof claim.claim !== "string" ||
        !claim.claim.trim() ||
        !Array.isArray(claim.citations) ||
        typeof claim.reason !== "string" ||
        !["supported", "unsupported", "uncertain"].includes(
          claim.status
        )
      ) {
        throw new Error(
          `Invalid verification result at claim ${index + 1}`
        );
      }

      // A factual claim without a citation cannot be considered supported.
      if (claim.citations.length === 0) {
        return {
          ...claim,
          status: "unsupported",
          reason: "This factual claim has no citation.",
        };
      }

      // Check whether all cited source numbers actually exist.
      const hasInvalidCitation = claim.citations.some(
        sourceNumber =>
          !Number.isInteger(sourceNumber) ||
          !validSourceNumbers.has(sourceNumber)
      );

      if (hasInvalidCitation) {
        return {
          ...claim,
          status: "unsupported",
          reason: "The claim references an invalid source number.",
        };
      }

      return claim;
    });

    // Calculate coverage using application code.
    const coverage = {
      totalClaims: claims.length,
      supportedClaims: claims.filter(
        claim => claim.status === "supported"
      ).length,
      unsupportedClaims: claims.filter(
        claim => claim.status === "unsupported"
      ).length,
      uncertainClaims: claims.filter(
        claim => claim.status === "uncertain"
      ).length,
    };

    const isValid =
      coverage.totalClaims > 0 &&
      coverage.supportedClaims === coverage.totalClaims;

    return {
      isValid,
      coverage,
      claims,
    };

  } catch (error) {
    throw new Error(
      `Citation verification failed: ${error.message}`
    );
  }
}
