
import { randomUUID } from "node:crypto";
import { generateEmbedding } from "../services/embedding.service.js";

const QDRANT_URL =  process.env.QDRANT_URL || "http://localhost:6333";

const COLLECTION = "rag_document_chunks";

async function testQdrantInsert() {
  const content = "MongoDB indexes improve read performance by reducing collection scans.";

  // 1. Generate a real embedding using Ollama.
  const vector = await generateEmbedding(content);

  console.log("Embedding dimensions:", vector.length);

  // 2. Create a Qdrant point.
  const point = {
    id: randomUUID(),
    vector,
    payload: {
      documentId: randomUUID(),
      documentTitle: "MongoDB Performance Guide",
      chunkIndex: 0,
      content,
    },
  };

  // 3. Insert the point into Qdrant.
  const response = await fetch(
    `${QDRANT_URL}/collections/${COLLECTION}/points?wait=true`,
    {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        points: [point],
      }),
    }
  );

  const result = await response.json();

  if (!response.ok) {
    throw new Error(JSON.stringify(result));
  }

  console.log("\nQdrant insertion result:");
  console.log(result);

  console.log("\nInserted point ID:", point.id);
}

testQdrantInsert().catch(console.error);
