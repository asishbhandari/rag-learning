import { randomUUID } from "node:crypto";
import { performance } from "node:perf_hooks";

import { chunkText } from "./chunk.service.js";
import { generateEmbedding } from "./embedding.service.js";
import { saveChunks } from "../repositories/vector.repository.js";
// import { saveChunks } from "../repositories/qdrant.repository.js";
// import { saveChunks } from "../repositories/postgres.repository.js";
// import { saveChunks } from "../repositories/memory.repository.js";

const EMBEDDING_CONCURRENCY = Math.max(
    1,
    Number.parseInt(process.env.EMBEDDING_CONCURRENCY || "2", 10)
);

export async function ingestDocument({ title, text }) {
    const totalStart = performance.now();
    const timings = {};
    if (!title || typeof title !== "string") {
        throw new Error("Document title is required");
    }

    if (typeof text !== "string" || !text.trim()) {
        throw new Error("Document text is required");
    }

    // 1. Create a unique ID for this document
    const documentId = randomUUID();

    let start = performance.now();

    // 2. Split document into chunks
    const textChunks = chunkText(text);
    timings.chunkingMs = performance.now() - start;

    if (textChunks.length === 0) {
        throw new Error("No text chunks were generated");
    }
    // 3. Generate an embedding for each chunk
    start = performance.now();
    const processedChunks = [];

    // for (const chunk of textChunks) {
    //     const embedding = await generateEmbedding(chunk.content);

    //     processedChunks.push({
    //         id: randomUUID(),
    //         documentId,
    //         documentTitle: title,
    //         chunkIndex: chunk.chunkIndex,
    //         content: chunk.content,
    //         start: chunk.start,
    //         end: chunk.end,
    //         embedding,
    //         createdAt: new Date().toISOString(),
    //     });
    // }
    for (let i = 0; i < textChunks.length; i += EMBEDDING_CONCURRENCY) {
        const batch = textChunks.slice(i,i + EMBEDDING_CONCURRENCY);

        const batchResults = await Promise.all(
        batch.map(async (chunk) => {
            const embedding = await generateEmbedding(chunk.content);

            return {
                id: randomUUID(),
                documentId,
                documentTitle: title,
                chunkIndex: chunk.chunkIndex,
                content: chunk.content,
                start: chunk.start,
                end: chunk.end,
                embedding,
                createdAt: new Date().toISOString(),
                };
            })
        );

        processedChunks.push(...batchResults);
    }

    timings.embeddingMs = performance.now() - start;
    start = performance.now();

    // 4. Save all processed chunks
    await saveChunks(processedChunks);

    timings.persistenceMs = performance.now() - start;
    timings.totalMs = performance.now() - totalStart;

    console.log("Document ingestion performance:", {
        documentId,
        totalChunks: processedChunks.length,
        embeddingConcurrency: EMBEDDING_CONCURRENCY,
        ...timings,
    });
    // 5. Return ingestion summary
    return {
        documentId,
        title,
        totalChunks: processedChunks.length,
    };
}