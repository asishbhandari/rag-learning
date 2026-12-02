
import assert from "node:assert/strict";
import { ingestDocument } from "../services/ingestion.service.js";
import { clearChunks } from "../repositories/memory.repository.js";
import { retrieveRelevantChunks } from "../services/retrieval.service.js";

const documentText = `
MongoDB indexes improve database query performance by reducing the number of
documents MongoDB needs to scan. Without a suitable index, MongoDB may perform
a collection scan.

A single field index is created on one field. A compound index is created
using multiple fields. The order of fields in a compound index matters because
MongoDB can use the index efficiently for queries matching the index prefix.

Indexes consume storage and add overhead to write operations because insert,
update, and delete operations may also require index updates.

Use explain to inspect query execution plans and determine whether queries use
indexes or perform collection scans. Query optimization involves understanding
query patterns, selecting suitable indexes, and avoiding unnecessary data scans.

Redis is an in-memory data store commonly used for caching. It can reduce
database load and improve response times when frequently accessed data is
cached. Cache expiration and eviction policies help manage memory.

Node.js uses an event loop to handle asynchronous operations. Blocking the
event loop with CPU-intensive work can reduce application throughput and
increase response latency.
`;

async function testRetrieval() {
  clearChunks();

  // Step 1: Ingest our sample document
  const ingestionResult = await ingestDocument({
    title: "Backend Engineering Notes",
    text: documentText,
  });

  console.log("Document ingested:", ingestionResult.totalChunks, "chunks");

  // Step 2: Search the document
  const query = "How can I improve MongoDB query performance?";

  const results = await retrieveRelevantChunks(query, 3);

  // Step 3: Verify results
  assert.equal(results.length, 3);

  assert.ok(results.every((result => typeof result.score === "number")));
  assert.ok(results.every((result => result.content.length > 0)));

  // Scores must be sorted descending
  for (let i = 1; i < results.length; i++) {
    assert.ok(results[i - 1].score >= results[i].score);
  }

  console.log("\nQuery:", query);
  console.log("\nTop results:");

  results.forEach((result, index) => {
    console.log(`\n--- Result ${index + 1} ---`);
    console.log("Score:", result.score.toFixed(4));
    console.log("Chunk:", result.content.slice(0, 200));
  });

  console.log("\nAll retrieval tests passed!");
}

testRetrieval().catch((error) => {
  console.error("Retrieval test failed:", error);
  process.exitCode = 1;
});
