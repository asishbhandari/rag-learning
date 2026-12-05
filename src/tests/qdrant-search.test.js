
import { generateEmbedding } from "../services/embedding.service.js";

const QDRANT_URL =
  process.env.QDRANT_URL || "http://localhost:6333";

const COLLECTION = "rag_document_chunks";

async function testQdrantSearch() {
  const question =
    "How do MongoDB indexes improve query performance?";

  // 1. Generate query embedding.
  const queryVector = await generateEmbedding(question);

  // 2. Search Qdrant.
  const response = await fetch(
    `${QDRANT_URL}/collections/${COLLECTION}/points/query`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        query: queryVector,
        limit: 3,
        with_payload: true,
      }),
    }
  );

  const result = await response.json();

  if (!response.ok) {
    throw new Error(JSON.stringify(result));
  }

  // 3. Display results.
  console.log("\nQuestion:", question);
  console.log("\nRetrieved chunks:\n");

  for (const [index, point] of result.result.points.entries()) {
    console.log(`Result ${index + 1}`);
    console.log("Content:", point.payload.content);
    console.log("Document:", point.payload.documentTitle);
    console.log("Similarity:", point.score.toFixed(4));
    console.log("-------------------------");
  }
}

testQdrantSearch().catch(console.error);
