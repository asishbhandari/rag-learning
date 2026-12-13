
export function buildRagPrompt(question, retrievedChunks) {
  if (!question || typeof question !== "string") {
    throw new Error("Question is required");
  }

  if (!Array.isArray(retrievedChunks) || retrievedChunks.length === 0) {
    throw new Error("At least one retrieved chunk is required");
  }

  const context = retrievedChunks
    .map((chunk, index) => {
      return `
        [Source ${index + 1}]
        Document: ${chunk.documentTitle}
        Chunk: ${chunk.chunkIndex}

        ${chunk.content}
      `;
    })
    .join("\n---\n");

  return {
    question,
    context,
  };
}
