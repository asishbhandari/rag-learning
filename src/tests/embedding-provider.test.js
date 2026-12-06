
import {
  generateEmbedding,
  generateEmbeddings,
} from "../providers/embeddings/embedding.factory.js";

async function runTests() {
  console.log("\n========== EMBEDDING PROVIDER TEST ==========\n");

  // Test 1: Single embedding
  const text = "MongoDB indexes improve read performance.";

  const embedding = await generateEmbedding(text);

  console.log("Single embedding:");
  console.log("Vector dimensions:", embedding.length);
  console.log("First 5 values:", embedding.slice(0, 5));

  if (!Array.isArray(embedding) || embedding.length === 0) {
    throw new Error("Single embedding test failed");
  }

  // Test 2: Batch embeddings
  const texts = [
    "MongoDB indexes improve read performance.",
    "Redis is an in-memory data store.",
    "PostgreSQL supports vector search using pgvector.",
  ];

  const embeddings = await generateEmbeddings(texts);

  console.log("\nBatch embeddings:");
  console.log("Number of vectors:", embeddings.length);
  console.log(
    "Vector dimensions:",
    embeddings.map(item => item.length)
  );

  if (embeddings.length !== texts.length) {
    throw new Error("Batch embedding count mismatch");
  }

  if (embeddings.some(
    item => !Array.isArray(item) || item.length === 0
  )) {
    throw new Error("Batch embedding test failed");
  }

  // Test 3: Verify consistent dimensions
  const dimensions = new Set(embeddings.map(item => item.length));

  if (dimensions.size !== 1) {
    throw new Error("Embedding dimensions are inconsistent");
  }

  console.log("\nAll embedding provider tests passed!");
}

runTests().catch(error => {
  console.error("\nEmbedding provider test failed:", error);
  process.exitCode = 1;
});
