
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

import { generateEmbedding } from "../services/embedding.service.js";

import {
  saveChunks,
  searchSimilarChunks,
  deleteChunksByDocumentId,
} from "../repositories/postgres.repository.js";

import { pool } from "../config/database.js";

async function testPostgresRetrieval() {
  const documentId = randomUUID();

  try {
    const texts = [
      "MongoDB indexes improve query performance by reducing collection scans.",
      "Redis is an in-memory data store commonly used for caching.",
      "PostgreSQL with pgvector supports vector similarity search.",
    ];

    const chunks = [];

    // Generate real embeddings using Ollama
    for (let i = 0; i < texts.length; i++) {
      const embedding = await generateEmbedding(texts[i]);

      chunks.push({
        id: randomUUID(),
        documentId,
        documentTitle: "Vector Search Test",
        chunkIndex: i,
        content: texts[i],
        embedding,
        createdAt: new Date().toISOString(),
      });
    }

    await saveChunks(chunks);

    const question = "How do MongoDB indexes improve query performance?";
    const queryEmbedding = await generateEmbedding(question);

    const results = await searchSimilarChunks(queryEmbedding, 3);

    assert.equal(results.length >= 3, true);

    // Verify results are sorted by similarity, highest first
    for (let i = 1; i < results.length; i++) {
      assert.ok(results[i - 1].score >= results[i].score);
    }

    console.log("\nQuestion:", question);
    console.log("\nRetrieved chunks:\n");

    results.forEach((chunk, index) => {
      console.log(`Result ${index + 1}`);
      console.log("Content:", chunk.content);
      console.log("Similarity:", chunk.score.toFixed(4));
      console.log();
    });

    console.log("PostgreSQL similarity search test passed!");
  } finally {
    await deleteChunksByDocumentId(documentId);
    await pool.end();
  }
}

testPostgresRetrieval().catch((error) => {
  console.error("PostgreSQL retrieval test failed:", error);
  process.exitCode = 1;
});
