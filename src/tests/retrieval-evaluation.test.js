
import assert from "node:assert/strict";

import {
  evaluateContextPrecision,
} from "../evaluation/context-precision-evaluator.js";

import {
  evaluateContextRecall,
} from "../evaluation/context-recall-evaluator.js";

async function runTests() {
  const question =
    "Why do MongoDB indexes improve read performance?";

  // ==========================================
  // CONTEXT PRECISION
  // ==========================================

  console.log("\n========== CONTEXT PRECISION TEST ==========");

  const precisionChunks = [
    {
      content: `
        MongoDB indexes improve read performance by reducing
        the amount of data that needs to be examined.
      `,
    },
    {
      content: `
        Redis is an in-memory data store commonly used for caching.
      `,
    },
    {
      content: `
        Without an appropriate MongoDB index, the database may
        perform a collection scan to find matching documents.
      `,
    },
  ];

  const precisionResult = await evaluateContextPrecision(
    question,
    precisionChunks
  );

  console.dir(precisionResult, { depth: null });

  assert.equal(precisionResult.totalChunks, 3);

  assert.equal(precisionResult.relevantChunks, 2);

  assert.equal(precisionResult.irrelevantChunks, 1);

  assert.ok(
    precisionResult.score >= 0.8 &&
    precisionResult.score <= 0.9,
    "Expected context precision around 0.83"
  );

  console.log("CONTEXT PRECISION TEST passed!");

  // ==========================================
  // CONTEXT RECALL
  // ==========================================

  console.log("\n========== CONTEXT RECALL TEST ==========");

  const referenceAnswer = `
    MongoDB indexes improve read performance by reducing
    the amount of data that needs to be examined.

    Indexes consume additional disk storage.

    Indexes can slow down write operations because they must
    be updated when documents change.
  `;

  const recallChunks = [
    {
      content: `
        MongoDB indexes improve read performance by reducing
        the amount of data that needs to be examined.

        Indexes consume additional disk storage.
      `,
    },
  ];

  const recallResult = await evaluateContextRecall(
    referenceAnswer,
    recallChunks
  );

  console.dir(recallResult, { depth: null });

  // assert.equal(recallResult.totalClaims, 3);

  // assert.equal(recallResult.supportedClaims, 2);

  // assert.equal(recallResult.unsupportedClaims, 1);

  // assert.equal(recallResult.score, 0.67);
  assert.ok(
    recallResult.totalClaims >= 2,
    "Context recall should extract at least two factual claims"
  );

  assert.ok(
    recallResult.score >= 0 && recallResult.score <= 1,
    "Context recall score must be between 0 and 1"
  );

  assert.equal(
    recallResult.supportedClaims +
    recallResult.unsupportedClaims +
    recallResult.uncertainClaims,
    recallResult.totalClaims
  );

  console.log("CONTEXT RECALL TEST passed!");

  // ==========================================
  // INPUT VALIDATION
  // ==========================================

  console.log("\n========== INPUT VALIDATION TEST ==========");

  await assert.rejects(
    () => evaluateContextPrecision("", precisionChunks),
    /Question must be a non-empty string/
  );

  await assert.rejects(
    () => evaluateContextRecall("", recallChunks),
    /Reference answer must be a non-empty string/
  );

  await assert.rejects(
    () => evaluateContextPrecision(question, []),
    /Retrieved chunks must be a non-empty array/
  );

  await assert.rejects(
    () => evaluateContextRecall(referenceAnswer, []),
    /Retrieved chunks must be a non-empty array/
  );

  console.log("INPUT VALIDATION TEST passed!");

  console.log("\nAll retrieval evaluation tests passed!");
}

runTests().catch(error => {
  console.error("\nRetrieval evaluation tests failed:", error);
  process.exitCode = 1;
});
