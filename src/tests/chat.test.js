
import assert from "node:assert/strict";

import { ingestDocument } from "../services/ingestion.service.js";
import { chat } from "../services/chat.service.js";
// import { clearChunks } from "../repositories/memory.repository.js";

import {
  deleteChunksByDocumentId,
} from "../repositories/postgres.repository.js";

import { pool } from "../config/database.js";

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
  // clearChunks();
  let documentId;

  try {
    // Step 1: Ingest document
    const ingestionResult = await ingestDocument({
      title: "MongoDB Performance Guide",
      text: documentText,
    });
  
    documentId = ingestionResult.documentId;
  
    console.log("Document ingested:", ingestionResult.totalChunks, "chunks");
  
    // Step 2: Ask a question
    const question = "Why do MongoDB indexes improve read performance, and what are their disadvantages?";
  
    console.log("\nQuestion:", question);
    console.log("\nGenerating answer...\n");
  
    // Step 3: Execute complete RAG flow
    const result = await chat(question, 3);
  
    // Step 4: Validate response
    assert.ok(result.answer.length > 0);
    assert.ok(result.sources.length > 0);
  
    console.log("========== RAG ANSWER ==========\n");
    console.log(result.answer);
  
    console.log("\n========== SOURCES ==========\n");
  
    result.sources.forEach((source, index) => {
      console.log(`Source ${index + 1}:`);
      console.log("Document:", source.documentTitle);
      console.log("Chunk:", source.chunkIndex);
      console.log("Similarity:", source.score.toFixed(4));
      console.log();
    });
    console.log("PostgreSQL RAG chat test passed!");
    console.log("All RAG chat tests passed!");
    
  } finally {
    if (documentId) {
      await deleteChunksByDocumentId(documentId);
    }

    await pool.end();
  }
}

testChat().catch((error) => {
  // console.error("RAG chat test failed:", error);
  // process.exitCode = 1;
  console.error("PostgreSQL RAG chat test failed:", error);
  process.exitCode = 1;
});
