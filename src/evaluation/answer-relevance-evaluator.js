
import { generateText } from "../providers/llm/llm.factory.js";

export async function evaluateAnswerRelevance(question, answer) {
  if (typeof question !== "string" || !question.trim()) {
    throw new Error("Question must be a non-empty string");
  }

  if (typeof answer !== "string" || !answer.trim()) {
    throw new Error("Answer must be a non-empty string");
  }

  const systemPrompt = `
You are a strict answer relevance evaluator for a RAG system.

Your task is to evaluate how well a generated answer addresses
the user's question.

Evaluation guidelines:

1. Focus on whether the answer addresses the actual question.
2. Ignore whether the answer is factually correct.
3. Do not reward unrelated information.
4. An answer that only partially addresses the question should
   receive a partial score.
5. An answer that discusses a different topic should receive
   a very low score.
6. Do not reward keyword overlap alone.
7. Do not use external knowledge to judge the answer.

Scoring rubric:

1.0 = Directly and completely answers the question.
0.8 = Highly relevant, with minor omissions.
0.6 = Partially answers the question.
0.4 = Weakly relevant; misses important aspects.
0.2 = Mostly unrelated.
0.0 = Completely unrelated or does not answer the question.

Return ONLY valid JSON in this exact structure:

{
  "score": 0.8,
  "reason": "Explanation of the relevance score"
}

The score must be a number between 0 and 1.
`;

  const userPrompt = `
USER QUESTION:
${question}

GENERATED ANSWER:
${answer}

Evaluate the answer's relevance to the question.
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
      typeof parsedResult.score !== "number" ||
      !Number.isFinite(parsedResult.score) ||
      parsedResult.score < 0 ||
      parsedResult.score > 1 ||
      typeof parsedResult.reason !== "string" ||
      !parsedResult.reason.trim()
    ) {
      throw new Error("LLM returned an invalid relevance evaluation");
    }

    return {
      score: Number(parsedResult.score.toFixed(2)),
      reason: parsedResult.reason,
    };

  } catch (error) {
    throw new Error(
      `Answer relevance evaluation failed: ${error.message}`
    );
  }
}
