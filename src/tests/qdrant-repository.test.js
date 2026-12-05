
import { randomUUID } from "node:crypto";

import { generateEmbedding } from "../services/embedding.service.js";

import {
    deleteChunksByDocumentId,
  saveChunks,
  searchSimilarChunks,
} from "../repositories/qdrant.repository.js";

async function testQdrantRepository() {
  const content =
    "MongoDB indexes improve query performance by reducing collection scans.";

  const embedding = await generateEmbedding(content);

  const documentId = randomUUID();

  const chunks = [
    {
      id: randomUUID(),
      documentId,
      documentTitle: "Qdrant Repository Test",
      chunkIndex: 0,
      content,
      start: 0,
      end: content.length,
      embedding,
      createdAt: new Date().toISOString(),
    },
  ];

  // Test insertion.
  await saveChunks(chunks);

  console.log("Chunks saved successfully!");

  // Test retrieval.
  const queryEmbedding = await generateEmbedding(
    "Why do MongoDB indexes improve read performance?"
  );

  const results = await searchSimilarChunks(queryEmbedding, 3);

  console.log("\nRetrieved chunks:\n");

  for (const [index, chunk] of results.entries()) {
    console.log(`Result ${index + 1}`);
    console.log("Content:", chunk.content);
    console.log("Document:", chunk.documentTitle);
    console.log("Similarity:", chunk.score.toFixed(4));
    console.log("--------------------");
  }

  console.log("\nQdrant repository test passed!");
  await deleteChunksByDocumentId(documentId);
  console.log("\nTest document deleted successfully!");

}

testQdrantRepository().catch(console.error);
