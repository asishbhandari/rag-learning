
import { evaluateFaithfulness } from "./faithfulness-evaluator.js";
import { evaluateAnswerRelevance } from "./answer-relevance-evaluator.js";
import { evaluateContextPrecision } from "./context-precision-evaluator.js";
import { evaluateContextRecall } from "./context-recall-evaluator.js";
import { evaluateAnswerCorrectness } from "./answer-correctness-evaluator.js";

export async function evaluateRagResponse({
  question,
  answer,
  referenceAnswer,
  retrievedChunks,
}) {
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

  if (
    !Array.isArray(retrievedChunks) ||
    retrievedChunks.length === 0
  ) {
    throw new Error("Retrieved chunks must be a non-empty array");
  }

  console.log("\n========== RAG EVALUATION STARTED ==========");

  const faithfulness = await evaluateFaithfulness(
    answer,
    retrievedChunks
  );

  console.log("Faithfulness evaluation completed.");

  const answerRelevance = await evaluateAnswerRelevance(
    question,
    answer
  );

  console.log("Answer relevance evaluation completed.");

  const contextPrecision = await evaluateContextPrecision(
    question,
    retrievedChunks
  );

  console.log("Context precision evaluation completed.");

  const contextRecall = await evaluateContextRecall(
    referenceAnswer,
    retrievedChunks
  );

  console.log("Context recall evaluation completed.");

  const answerCorrectness = await evaluateAnswerCorrectness(
    question,
    answer,
    referenceAnswer
  );

  console.log("Answer correctness evaluation completed.");

  return {
    question,

    metrics: {
      faithfulness,
      answerRelevance,
      contextPrecision,
      contextRecall,
      answerCorrectness,
    },

    summary: {
      totalMetrics: 5,
      completedMetrics: 5,
      status: "completed",
    },
  };
}
