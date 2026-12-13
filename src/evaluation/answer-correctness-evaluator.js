
import { generateText } from "../providers/llm/llm.factory.js";

export async function evaluateAnswerCorrectness(
  question,
  answer,
  referenceAnswer
) {
  if (typeof question !== "string" || !question.trim()) {
    throw new Error("Question must be a non-empty string");
  }

  if (typeof answer !== "string" || !answer.trim()) {
    throw new Error("Answer must be a non-empty string");
  }

  if (
    typeof referenceAnswer !== "string" ||
    !referenceAnswer.trim()
  ) {
    throw new Error("Reference answer must be a non-empty string");
  }

  const prompt = `
    You are an expert evaluator for a Retrieval-Augmented Generation (RAG) system.

    Evaluate the correctness of a generated answer by comparing it with a reference answer.

    QUESTION:
    ${question}

    REFERENCE ANSWER:
    ${referenceAnswer}

    GENERATED ANSWER:
    ${answer}

    EVALUATION CRITERIA:

    1. Factual agreement:
    Does the generated answer contain information consistent with the reference answer?

    2. Information coverage:
    Does it include the important facts and key points from the reference answer?

    3. Contradictions:
    Does it contain claims that contradict the reference answer?

    4. Unsupported additions:
    Does it introduce claims that are not supported by the reference answer?

    SCORING:
    - 1.0: Fully correct. Covers all important information without contradictions.
    - 0.8: Mostly correct. Minor omissions or harmless differences.
    - 0.6: Partially correct. Some important information is missing.
    - 0.4: Contains significant omissions or questionable claims.
    - 0.2: Mostly incorrect, with only a small amount of correct information.
    - 0.0: Completely incorrect or unrelated.

    IMPORTANT:
    - Different wording is acceptable if the meaning is equivalent.
    - Do not penalize an answer simply for being shorter.
    - Do not reward irrelevant extra information.
    - Do not use outside knowledge to judge correctness.
    - Evaluate semantic meaning, not exact wording.

    Return ONLY valid JSON in this exact format:

    {
    "score": 0.8,
    "reason": "Explain why this score was assigned."
    }
    `;

    const systemPrompt = `
        You are an expert evaluator for Retrieval-Augmented Generation systems.

        Your task is to evaluate the factual correctness of generated answers
        against reference answers.

        Be objective, consistent, and strict.
        Return only valid JSON.
    `;

    const response = await generateText({
        systemPrompt,
        userPrompt: prompt,
    });

  let result;

  try {
    const cleanedResponse = response
      .trim()
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/, "");

    result = JSON.parse(cleanedResponse);
  } catch {
    throw new Error(
      `Invalid JSON response from answer correctness evaluator: ${response}`
    );
  }

  if (
    typeof result.score !== "number" ||
    !Number.isFinite(result.score) ||
    result.score < 0 ||
    result.score > 1
  ) {
    throw new Error("Invalid answer correctness score");
  }

  if (
    typeof result.reason !== "string" ||
    !result.reason.trim()
  ) {
    throw new Error("Answer correctness reason is required");
  }

  return {
    score: Number(result.score.toFixed(2)),
    reason: result.reason.trim(),
  };
}