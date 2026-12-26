import { randomUUID } from "node:crypto";
import { performance } from "node:perf_hooks";

import { appConfig } from "../config/ai.config.js";
import { chunkText } from "./chunk.service.js";
import { generateEmbeddings } from "./embedding.service.js";
import { saveChunks } from "../repositories/vector.repository.js";

export async function ingestDocument({ title, text, ownerId }) {
  const totalStart = performance.now();
  const timings = {};

  if (!title || typeof title !== "string") throw new Error("Document title is required");
  if (typeof text !== "string" || !text.trim()) throw new Error("Document text is required");
  if (!ownerId) throw new Error("ownerId is required");

  const documentId = randomUUID();

  let start = performance.now();
  const textChunks = chunkText(text);
  timings.chunkingMs = performance.now() - start;

  if (textChunks.length === 0) throw new Error("No text chunks were generated");
  if (textChunks.length > appConfig.maxChunksPerDocument) {
    throw new Error(
      `Document is too large (${textChunks.length} chunks, max ${appConfig.maxChunksPerDocument}). Please upload a smaller file.`
    );
  }

  start = performance.now();
  const embeddings = await generateEmbeddings(textChunks.map((c) => c.content));
  timings.embeddingMs = performance.now() - start;

  const createdAt = new Date().toISOString();
  const processedChunks = textChunks.map((chunk, i) => ({
    id: randomUUID(),
    ownerId,
    documentId,
    documentTitle: title,
    chunkIndex: chunk.chunkIndex,
    content: chunk.content,
    start: chunk.start,
    end: chunk.end,
    embedding: embeddings[i],
    createdAt,
  }));

  start = performance.now();
  await saveChunks(processedChunks);
  timings.persistenceMs = performance.now() - start;
  timings.totalMs = performance.now() - totalStart;

  console.log("Document ingestion performance:", { documentId, totalChunks: processedChunks.length, ...timings });
  return { documentId, title, totalChunks: processedChunks.length };
}