
import { generateText } from "../providers/llm/llm.factory.js";

export async function evaluateContextPrecision(question, retrievedChunks) {
  if (typeof question !== "string" || !question.trim()) {
    throw new Error("Question must be a non-empty string");
  }

  if (!Array.isArray(retrievedChunks) || retrievedChunks.length === 0) {
    throw new Error("Retrieved chunks must be a non-empty array");
  }

  const chunks = retrievedChunks.map((chunk, index) => {
    if (typeof chunk.content !== "string" || !chunk.content.trim()) {
      throw new Error(`Invalid content in chunk ${index + 1}`);
    }

    return {
      rank: index + 1,
      content: chunk.content,
    };
  });

  const systemPrompt = `
You are a strict retrieval context relevance evaluator.

Your task is to determine whether each retrieved chunk is relevant
to answering the user's question.

Rules:

1. Evaluate every chunk independently.
2. A chunk is relevant if it contains useful information for answering
   the question.
3. A chunk containing only loosely related keywords is not relevant.
4. Do not use external knowledge.
5. Preserve the original chunk ranks.
6. Do not omit any chunk.

Return ONLY valid JSON in this format:

{
  "chunks": [
    {
      "rank": 1,
      "isRelevant": true,
      "reason": "Explanation"
    }
  ]
}
`;

  const userPrompt = `
QUESTION:
${question}

RETRIEVED CHUNKS:

${chunks.map(chunk =>
  `[Rank ${chunk.rank}]\n${chunk.content}`
).join("\n\n")}

Evaluate every retrieved chunk independently.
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
      !Array.isArray(parsedResult.chunks) ||
      parsedResult.chunks.length !== chunks.length
    ) {
      throw new Error("LLM returned an invalid chunks array");
    }

    const resultsByRank = new Map();

    for (const result of parsedResult.chunks) {
      if (
        !Number.isInteger(result.rank) ||
        result.rank < 1 ||
        result.rank > chunks.length ||
        typeof result.isRelevant !== "boolean" ||
        typeof result.reason !== "string" ||
        resultsByRank.has(result.rank)
      ) {
        throw new Error("LLM returned an invalid chunk evaluation");
      }

      resultsByRank.set(result.rank, result);
    }

    const evaluations = chunks.map(chunk => {
      const result = resultsByRank.get(chunk.rank);

      if (!result) {
        throw new Error(`Missing evaluation for rank ${chunk.rank}`);
      }

      return result;
    });

    // Calculate Average Precision using original retrieval order.
    let relevantCount = 0;
    let precisionSum = 0;

    for (let i = 0; i < evaluations.length; i++) {
      if (evaluations[i].isRelevant) {
        relevantCount++;

        const precisionAtRank = relevantCount / (i + 1);
        precisionSum += precisionAtRank;
      }
    }

    const score = relevantCount > 0
      ? precisionSum / relevantCount
      : 0;

    return {
      score: Number(score.toFixed(2)),
      totalChunks: chunks.length,
      relevantChunks: relevantCount,
      irrelevantChunks: chunks.length - relevantCount,
      chunks: evaluations,
    };

  } catch (error) {
    throw new Error(
      `Context precision evaluation failed: ${error.message}`
    );
  }
}
