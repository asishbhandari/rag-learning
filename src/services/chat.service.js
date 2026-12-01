
import { retrieveRelevantChunks } from "./retrieval.service.js";
import { generateAnswer } from "./llm.service.js";

export async function chatWithDocuments(question, vectorRepository) {
  // Retrieve relevant document chunks
  const retrievedChunks = await retrieveRelevantChunks(
    question,
    vectorRepository,
    3
  );

  if (retrievedChunks.length === 0) {
    return {
      answer: "I don't have any documents to search yet.",
      sources: []
    };
  }

  // Generate answer using retrieved context
  const answer = await generateAnswer(question, retrievedChunks);

  // Return answer and source information
  return {
    answer,
    sources: retrievedChunks.map(chunk => ({
      documentId: chunk.documentId,
      documentTitle: chunk.documentTitle,
      chunkIndex: chunk.chunkIndex,
      score: Number(chunk.score.toFixed(4))
    }))
  };
}
