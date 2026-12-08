
import assert from "node:assert/strict";

import {
  evaluateAnswerRelevance,
} from "../evaluation/answer-relevance-evaluator.js";

async function runTests() {
  const question =
    "Why do MongoDB indexes improve read performance?";

  // TEST 1: Relevant answer
  console.log("\n========== RELEVANT ANSWER TEST ==========");

  const relevantResult = await evaluateAnswerRelevance(
    question,
    `
      MongoDB indexes improve read performance by reducing
      the amount of data that needs to be examined.

      Without an appropriate index, MongoDB may perform
      a collection scan to find matching documents.
    `
  );

  console.dir(relevantResult, { depth: null });

  assert.ok(
    relevantResult.score >= 0.8,
    "Expected a highly relevant answer"
  );

  console.log("RELEVANT ANSWER TEST passed!");

  // TEST 2: Partially relevant answer
  console.log("\n========== PARTIAL ANSWER TEST ==========");

  const partialResult = await evaluateAnswerRelevance(
    question,
    `
      MongoDB indexes are data structures used to improve
      database performance.
    `
  );

  console.dir(partialResult, { depth: null });

  assert.ok(
    partialResult.score >= 0.3 &&
    partialResult.score <= 0.8,
    "Expected a partially relevant answer"
  );

  console.log("PARTIAL ANSWER TEST passed!");

  // TEST 3: Irrelevant answer
  console.log("\n========== IRRELEVANT ANSWER TEST ==========");

  const irrelevantResult = await evaluateAnswerRelevance(
    question,
    `
      MongoDB supports replica sets for high availability.
      Aggregation pipelines are used to process documents.
      Redis is commonly used as an in-memory cache.
    `
  );

  console.dir(irrelevantResult, { depth: null });

  assert.ok(
    irrelevantResult.score <= 0.3,
    "Expected a low relevance score"
  );

  console.log("IRRELEVANT ANSWER TEST passed!");

  // TEST 4: Input validation
  console.log("\n========== INPUT VALIDATION TEST ==========");

  await assert.rejects(
    () => evaluateAnswerRelevance("", "Some answer"),
    /Question must be a non-empty string/
  );

  await assert.rejects(
    () => evaluateAnswerRelevance(question, ""),
    /Answer must be a non-empty string/
  );

  console.log("INPUT VALIDATION TEST passed!");

  console.log("\nAll answer relevance tests passed!");
}

runTests().catch(error => {
  console.error("\nAnswer relevance tests failed:", error);
  process.exitCode = 1;
});
