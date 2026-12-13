
import assert from "node:assert/strict";

import { ingestDocument } from "../services/ingestion.service.js";
import { chat } from "../services/chat.service.js";
import { deleteChunksByDocumentId } from "../repositories/vector.repository.js";

import { evaluateRagResponse } from "../evaluation/evaluation-runner.js";
import { evaluationDataset } from "../evaluation/dataset.js";
import { retrieveRelevantChunks } from "../services/retrieval.service.js";

const documentText = `
MongoDB indexing is an important technique for improving query performance.

Without an appropriate index, MongoDB may perform a collection scan.
This means it examines documents in a collection to find matching records.

A single field index is created on one field.
A compound index contains multiple fields.
The order of fields in a compound index matters because MongoDB can use
the index efficiently based on the query and sort patterns.

Indexes improve read performance by reducing the amount of data that
needs to be examined. However, indexes consume additional disk storage
and can slow down write operations because indexes must also be updated
when documents are inserted, updated, or deleted.

MongoDB provides the explain method to inspect query execution plans.
Developers can use explain to understand whether a query uses an index
or performs a collection scan.

Redis is an in-memory data store commonly used for caching.
It can reduce database load by storing frequently accessed data.
`;

async function testChat() {
  let documentId;

  try {
    // Step 1: Find the evaluation test case
    const evaluationCase = evaluationDataset.find(
      (item) => item.id === "mongodb-indexes-001"
    );

    if (!evaluationCase) {
      throw new Error(
        "MongoDB evaluation test case not found in dataset"
      );
    }

    const question = evaluationCase.question;

    console.log("\n========== DOCUMENT INGESTION ==========");

    // Step 2: Ingest document
    const ingestionResult = await ingestDocument({
      title: "MongoDB Performance Guide",
      text: documentText,
    });

    documentId = ingestionResult.documentId;

    console.log(
      "Document ingested:",
      ingestionResult.totalChunks,
      "chunks"
    );

    console.log("\nQuestion:", question);

    console.log("\n========== RETRIEVAL DIAGNOSTICS ==========");

console.log("Ingestion result:");
console.dir(ingestionResult, { depth: null });

// Test A: Retrieval without document filter
const unfilteredChunks = await retrieveRelevantChunks(question, 3);

console.log("\nUnfiltered retrieval count:", unfilteredChunks.length);

console.log(
  "Unfiltered document IDs:",
  unfilteredChunks.map(chunk => chunk.documentId)
);

// Test B: Retrieval with document filter
const filteredChunks = await retrieveRelevantChunks(
  question,
  3,
  { documentId }
);

console.log("\nFiltered retrieval count:", filteredChunks.length);

console.log(
  "Expected document ID:",
  documentId
);

console.log(
  "Filtered document IDs:",
  filteredChunks.map(chunk => chunk.documentId)
);

console.log("\n==========================================");

    console.log("\n========== RAG CHAT ==========");

    // Step 3: Execute complete RAG flow
    const result = await chat(
      question,
      3,
      { documentId },
      { includeRetrievedChunks: true }
    );

    // Step 4: Validate response
    assert.ok(
      typeof result.answer === "string" &&
      result.answer.trim().length > 0,
      "RAG answer must not be empty"
    );

    assert.ok(
      result.sources.length > 0,
      "At least one source must be returned"
    );

    assert.ok(
      Array.isArray(result.retrievedChunks) &&
      result.retrievedChunks.length > 0,
      "Retrieved chunks must be returned for evaluation"
    );

    assert.ok(
      result.retrievedChunks.every(
        (chunk) => chunk.documentId === documentId
      ),
      "Retrieved chunks must belong to the ingested document"
    );

    console.log("\n========== RETRIEVED CHUNKS ==========");

    result.retrievedChunks.forEach((chunk, index) => {
      console.log(`Result ${index + 1}:`);
      console.log("Document:", chunk.documentTitle);
      console.log("Document ID:", chunk.documentId);
      console.log("Chunk:", chunk.chunkIndex);
      console.log("Content:", chunk.content);
      console.log("--------------------");
    });

    // Step 5: Citation validation
    console.log("\n========== CITATION VALIDATION ==========");
    console.dir(result.citationValidation, { depth: null });

    assert.equal(
      typeof result.citationValidation.isValid,
      "boolean"
    );

    // Step 6: Semantic citation verification
    console.log(
      "\n========== SEMANTIC CITATION VERIFICATION =========="
    );

    console.dir(result.semanticCitationVerification, {
      depth: null,
    });

    assert.ok(
      result.semanticCitationVerification.coverage,
      "Semantic citation coverage must be returned"
    );

    // Step 7: Display answer
    console.log("\n========== RAG ANSWER ==========\n");
    console.log(result.answer);

    // Step 8: Display sources
    console.log("\n========== SOURCES ==========\n");

    result.sources.forEach((source, index) => {
      console.log(`Source ${index + 1}:`);
      console.log("Document:", source.documentTitle);
      console.log("Chunk:", source.chunkIndex);
      console.log("Similarity:", source.score.toFixed(4));
      console.log();
    });

    // Step 9: Run all five evaluation metrics
    console.log("\n========== RAG EVALUATION ==========");

    const evaluationReport = await evaluateRagResponse({
      question,
      answer: result.answer,
      referenceAnswer: evaluationCase.referenceAnswer,
      retrievedChunks: result.retrievedChunks,
    });

    console.log("\n========== FINAL EVALUATION REPORT ==========");

    console.dir(evaluationReport, {
      depth: null,
    });

    // Step 10: Validate evaluation report
    assert.equal(
      evaluationReport.summary.totalMetrics,
      5
    );

    assert.equal(
      evaluationReport.summary.completedMetrics,
      5
    );

    assert.equal(
      evaluationReport.summary.status,
      "completed"
    );

    const metrics = evaluationReport.metrics;

    const scores = [
      metrics.faithfulness.score,
      metrics.answerRelevance.score,
      metrics.contextPrecision.score,
      metrics.contextRecall.score,
      metrics.answerCorrectness.score,
    ];

    for (const score of scores) {
      assert.ok(
        typeof score === "number" &&
        score >= 0 &&
        score <= 1,
        `Invalid evaluation score: ${score}`
      );
    }

    console.log("\n========== INTEGRATION TEST SUMMARY ==========");

    console.log("Document ingestion: PASSED");
    console.log("Qdrant retrieval: PASSED");
    console.log("RAG answer generation: PASSED");
    console.log("Citation validation: PASSED");
    console.log("Semantic citation verification: PASSED");
    console.log("Five-metric evaluation: PASSED");

    console.log("\nComplete Qdrant RAG integration test passed!");

  } finally {
    // Step 11: Clean up test document
    if (documentId) {
      await deleteChunksByDocumentId(documentId);

      console.log(
        "\nTest document cleaned up from selected database."
      );
    }
  }
}

testChat().catch((error) => {
  console.error("\nQdrant RAG integration test failed:", error);
  process.exitCode = 1;
});
