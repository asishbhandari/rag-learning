import assert from "node:assert/strict";
import { ingestDocument } from "../services/ingestion.service.js";
import {
  getAllChunks,
  getChunkCount,
  clearChunks,
} from "../repositories/memory.repository.js";

const sampleDocument = `
Database indexing is an important technique used to improve query performance.
Without an index, a database may need to scan every row to find matching records.
This operation is commonly called a full table scan.

MongoDB supports different types of indexes including single field indexes,
compound indexes, multikey indexes, and text indexes.

A compound index contains multiple fields. The order of fields in a compound
index matters because MongoDB uses the index according to the query and sort
patterns. Choosing the right field order can improve query performance.

Indexes are not free. They consume additional storage and can slow down write
operations because the database must update its indexes whenever data changes.

Database developers should analyze query patterns before creating indexes.
The explain method can be used to inspect query execution and understand
whether the database is using an index effectively.
`;

async function testIngestion() {
  // Start with clean memory
  clearChunks();

  const result = await ingestDocument({
    title: "MongoDB Indexing Guide",
    text: sampleDocument,
  });

  // Verify ingestion summary
  assert.ok(result.documentId);
  assert.equal(result.title, "MongoDB Indexing Guide");
  assert.ok(result.totalChunks > 1);

  // Verify chunks were stored
  const storedChunks = getAllChunks();

  assert.equal(getChunkCount(), result.totalChunks);

  // Verify chunk metadata
  assert.ok(storedChunks.every((chunk) => chunk.documentId === result.documentId));
  assert.ok(storedChunks.every((chunk) => chunk.documentTitle === result.title));

  // Verify embeddings
  assert.ok(storedChunks.every((chunk => Array.isArray(chunk.embedding))));
  assert.ok(storedChunks.every((chunk => chunk.embedding.length === 768)));

  // Verify text content exists
  assert.ok(storedChunks.every((chunk => chunk.content.length > 0)));

  console.log("Ingestion successful!");
  console.log("Document ID:", result.documentId);
  console.log("Chunks created:", result.totalChunks);
  console.log("Chunks stored:", getChunkCount());
  console.log("Embedding dimensions:", storedChunks[0].embedding.length);
  console.log("First chunk preview:", storedChunks[0].content.slice(0, 100));
}

testIngestion().catch((error) => {
  console.error("Ingestion test failed:", error);
  process.exitCode = 1;
});