
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

import {
  saveChunks,
  getChunkCount,
  deleteChunksByDocumentId,
} from "../repositories/postgres.repository.js";

import { pool } from "../config/database.js";

async function testPostgresRepository() {
  const documentId = randomUUID();

  try {
    const countBefore = await getChunkCount();

    // A test vector with 768 dimensions
    const embedding = Array(768).fill(0.1);

    const testChunk = {
      id: randomUUID(),
      documentId,
      documentTitle: "PostgreSQL Test Document",
      chunkIndex: 0,
      content: "This is a test chunk for pgvector.",
      embedding,
      createdAt: new Date().toISOString(),
    };

    await saveChunks([testChunk]);

    const countAfter = await getChunkCount();

    assert.equal(countAfter, countBefore + 1);

    console.log("Chunk inserted successfully!");

    // Verify the vector was actually stored
    const result = await pool.query(
      `
        SELECT
          content,
          vector_dims(embedding) AS dimensions
        FROM document_chunks
        WHERE document_id = $1
      `,
      [documentId]
    );

    assert.equal(result.rows.length, 1);
    assert.equal(result.rows[0].dimensions, 768);
    assert.equal(
      result.rows[0].content,
      "This is a test chunk for pgvector."
    );

    console.log("Stored vector dimensions:", result.rows[0].dimensions);
    console.log("Stored content:", result.rows[0].content);

    console.log("\nPostgreSQL repository test passed!");
  } finally {
    // Remove test data so it doesn't affect later tests
    await deleteChunksByDocumentId(documentId);
    await pool.end();
  }
}

testPostgresRepository().catch((error) => {
  console.error("PostgreSQL repository test failed:", error);
  process.exitCode = 1;
});
