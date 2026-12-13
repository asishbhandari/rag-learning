
import assert from "node:assert/strict";

import { evaluateRagResponse } from "../evaluation/evaluation-runner.js";
import { evaluationDataset } from "../evaluation/dataset.js";

async function runTests() {
  try {
    console.log("\n========== EVALUATION RUNNER TEST ==========");

    assert.ok(
      Array.isArray(evaluationDataset) &&
      evaluationDataset.length > 0,
      "Evaluation dataset must contain test cases"
    );

    const testCase = evaluationDataset[0];

    const report = await evaluateRagResponse({
      question: testCase.question,
      answer: testCase.answer,
      referenceAnswer: testCase.referenceAnswer,
      retrievedChunks: testCase.retrievedChunks,
    });

    console.log("\n========== COMPLETE EVALUATION REPORT ==========");
    console.dir(report, { depth: null });

    // Validate report structure.
    assert.equal(report.summary.totalMetrics, 5);
    assert.equal(report.summary.completedMetrics, 5);
    assert.equal(report.summary.status, "completed");

    const {
      faithfulness,
      answerRelevance,
      contextPrecision,
      contextRecall,
      answerCorrectness,
    } = report.metrics;

    // Validate all scores are within the expected range.
    const scores = [
      faithfulness.score,
      answerRelevance.score,
      contextPrecision.score,
      contextRecall.score,
      answerCorrectness.score,
    ];

    for (const score of scores) {
      assert.equal(typeof score, "number");
      assert.ok(
        score >= 0 && score <= 1,
        `Invalid evaluation score: ${score}`
      );
    }

    // Validate metric-specific output.
    assert.ok(Array.isArray(faithfulness.claims));
    assert.ok(Array.isArray(contextPrecision.chunks));
    assert.ok(Array.isArray(contextRecall.claims));

    assert.equal(typeof answerRelevance.reason, "string");
    assert.equal(typeof answerCorrectness.reason, "string");

    console.log("\nEVALUATION RUNNER TEST passed!");

    // Input validation tests.
    console.log("\n========== INPUT VALIDATION TEST ==========");

    await assert.rejects(
      () =>
        evaluateRagResponse({
          question: "",
          answer: testCase.answer,
          referenceAnswer: testCase.referenceAnswer,
          retrievedChunks: testCase.retrievedChunks,
        }),
      /Question must be a non-empty string/
    );

    await assert.rejects(
      () =>
        evaluateRagResponse({
          question: testCase.question,
          answer: "",
          referenceAnswer: testCase.referenceAnswer,
          retrievedChunks: testCase.retrievedChunks,
        }),
      /Answer must be a non-empty string/
    );

    await assert.rejects(
      () =>
        evaluateRagResponse({
          question: testCase.question,
          answer: testCase.answer,
          referenceAnswer: "",
          retrievedChunks: testCase.retrievedChunks,
        }),
      /Reference answer must be a non-empty string/
    );

    await assert.rejects(
      () =>
        evaluateRagResponse({
          question: testCase.question,
          answer: testCase.answer,
          referenceAnswer: testCase.referenceAnswer,
          retrievedChunks: [],
        }),
      /Retrieved chunks must be a non-empty array/
    );

    console.log("INPUT VALIDATION TEST passed!");

    console.log("\nAll evaluation runner tests passed!");
  } catch (error) {
    console.error("\nEvaluation runner tests failed:", error);
    process.exitCode = 1;
  }
}

runTests();
