// import assert from "node:assert/strict";
// import { ingestDocument } from "../services/ingestion.service.js";
// import {
//   getAllChunks,
//   getChunkCount,
//   clearChunks,
// } from "../repositories/memory.repository.js";

// const sampleDocument = `
// Database indexing is an important technique used to improve query performance.
// Without an index, a database may need to scan every row to find matching records.
// This operation is commonly called a full table scan.

// MongoDB supports different types of indexes including single field indexes,
// compound indexes, multikey indexes, and text indexes.

// A compound index contains multiple fields. The order of fields in a compound
// index matters because MongoDB uses the index according to the query and sort
// patterns. Choosing the right field order can improve query performance.

// Indexes are not free. They consume additional storage and can slow down write
// operations because the database must update its indexes whenever data changes.

// Database developers should analyze query patterns before creating indexes.
// The explain method can be used to inspect query execution and understand
// whether the database is using an index effectively.
// `;

// async function testIngestion() {
//   // Start with clean memory
//   clearChunks();

//   const result = await ingestDocument({
//     title: "MongoDB Indexing Guide",
//     text: sampleDocument,
//   });

//   // Verify ingestion summary
//   assert.ok(result.documentId);
//   assert.equal(result.title, "MongoDB Indexing Guide");
//   assert.ok(result.totalChunks > 1);

//   // Verify chunks were stored
//   const storedChunks = getAllChunks();

//   assert.equal(getChunkCount(), result.totalChunks);

//   // Verify chunk metadata
//   assert.ok(storedChunks.every((chunk) => chunk.documentId === result.documentId));
//   assert.ok(storedChunks.every((chunk) => chunk.documentTitle === result.title));

//   // Verify embeddings
//   assert.ok(storedChunks.every((chunk => Array.isArray(chunk.embedding))));
//   assert.ok(storedChunks.every((chunk => chunk.embedding.length === 768)));

//   // Verify text content exists
//   assert.ok(storedChunks.every((chunk => chunk.content.length > 0)));

//   console.log("Ingestion successful!");
//   console.log("Document ID:", result.documentId);
//   console.log("Chunks created:", result.totalChunks);
//   console.log("Chunks stored:", getChunkCount());
//   console.log("Embedding dimensions:", storedChunks[0].embedding.length);
//   console.log("First chunk preview:", storedChunks[0].content.slice(0, 100));
// }

// testIngestion().catch((error) => {
//   console.error("Ingestion test failed:", error);
//   process.exitCode = 1;
// });


import assert from "node:assert/strict";

import { ingestDocument } from "../services/ingestion.service.js";
import {
  getChunkCount,
  deleteChunksByDocumentId,
} from "../repositories/postgres.repository.js";
import { pool } from "../config/database.js";

async function testIngestion() {
  let documentId;

  try {
    const countBefore = await getChunkCount();

    const result = await ingestDocument({
      title: "PostgreSQL Ingestion Test",
      text: `
        PostgreSQL is a relational database.
        pgvector is an extension that supports vector similarity search.
        Embeddings represent text as numerical vectors.
        RAG retrieves relevant chunks before generating an answer.
      `,
    });

    documentId = result.documentId;

    console.log("Document ingested:", result.totalChunks, "chunks");

    const countAfter = await getChunkCount();

    assert.equal(
      countAfter,
      countBefore + result.totalChunks
    );

    const storedChunks = await pool.query(
      `
        SELECT
          id,
          document_id,
          document_title,
          chunk_index,
          content,
          vector_dims(embedding) AS dimensions
        FROM document_chunks
        WHERE document_id = $1
        ORDER BY chunk_index
      `,
      [documentId]
    );

    assert.equal(storedChunks.rows.length, result.totalChunks);

    for (const chunk of storedChunks.rows) {
      assert.equal(chunk.dimensions, 768);
      assert.equal(chunk.document_title, "PostgreSQL Ingestion Test");
    }

    console.log("Verified PostgreSQL chunks:");
    console.table(storedChunks.rows.map((chunk) => ({
      chunkIndex: chunk.chunk_index,
      dimensions: chunk.dimensions,
      content: chunk.content.slice(0, 60),
    })));

    console.log("\nPostgreSQL ingestion test passed!");
  } finally {
    if (documentId) {
      await deleteChunksByDocumentId(documentId);
    }

    await pool.end();
  }
}

testIngestion().catch((error) => {
  console.error("PostgreSQL ingestion test failed:", error);
  process.exitCode = 1;
});
