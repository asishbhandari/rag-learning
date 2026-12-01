
import { chunkText } from "./chunk.service.js";
import { generateEmbeddings } from "./embedding.service.js";

export async function ingestDocument(document, vectorRepository) {
  // 1. Split document into chunks
  const textChunks = chunkText(document.text);

  if (textChunks.length === 0) {
    return { documentId: document.id, chunksInserted: 0 };
  }

  // 2. Generate embeddings for all chunks
  const embeddings = await generateEmbeddings(textChunks);

  // 3. Create records
  const records = textChunks.map((text, index) => ({
    id: `${document.id}_chunk_${index}`,
    documentId: document.id,
    documentTitle: document.title,
    chunkIndex: index,
    text,
    embedding: embeddings[index],
    metadata: {
      source: document.title
    }
  }));

  // 4. Store records
  const inserted = await vectorRepository.insertChunks(records);

  return {
    documentId: document.id,
    chunksInserted: inserted
  };
}
