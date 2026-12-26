import { randomUUID } from "node:crypto";
import { chunkText } from "./chunk.service.js";
import { generateEmbedding } from "./embedding.service.js";
import { saveChunks } from "../repositories/vector.repository.js";
// import { saveChunks } from "../repositories/qdrant.repository.js";
// import { saveChunks } from "../repositories/postgres.repository.js";
// import { saveChunks } from "../repositories/memory.repository.js";

export async function ingestDocument({ title, text }) {
    if (!title || typeof title !== "string") {
        throw new Error("Document title is required");
    }

    if (typeof text !== "string" || !text.trim()) {
        throw new Error("Document text is required");
    }

    // 1. Create a unique ID for this document
    const documentId = randomUUID();

    // 2. Split document into chunks
    const textChunks = chunkText(text);

    if (textChunks.length === 0) {
        throw new Error("No text chunks were generated");
    }
    // 3. Generate an embedding for each chunk
    const processedChunks = [];

    for (const chunk of textChunks) {
        const embedding = await generateEmbedding(chunk.content);

        processedChunks.push({
            id: randomUUID(),
            documentId,
            documentTitle: title,
            chunkIndex: chunk.chunkIndex,
            content: chunk.content,
            start: chunk.start,
            end: chunk.end,
            embedding,
            createdAt: new Date().toISOString(),
        });
    }

    // 4. Save all processed chunks
    await saveChunks(processedChunks);

    // 5. Return ingestion summary
    return {
        documentId,
        title,
        totalChunks: processedChunks.length,
    };
}