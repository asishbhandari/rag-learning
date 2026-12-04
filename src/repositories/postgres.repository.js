import { pool } from "../config/database.js";


export async function saveChunks(chunks){
    if (!Array.isArray(chunks) || chunks.length === 0) {
        throw new Error("Chunks must be a non-empty array");
    }

    const client = await pool.connect();

    try {
        await client.query("BEGIN");
        const query = `
            INSERT INTO document_chunks (
                id,
                document_id,
                document_title,
                chunk_index,
                content,
                embedding,
                created_at
            )
            VALUES ($1, $2, $3, $4, $5, $6::vector, $7)
        `;

        for (const chunk of chunks) {
            if (!Array.isArray(chunk.embedding) ||
                chunk.embedding.length !== 768) {
                throw new Error("Embedding must contain 768 dimensions");
            }

            await client.query(query, [
                chunk.id,
                chunk.documentId,
                chunk.documentTitle,
                chunk.chunkIndex,
                chunk.content,
                JSON.stringify(chunk.embedding),
                chunk.createdAt,
            ]);
        }

        await client.query("COMMIT");
        return chunks;
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
}

export async function getChunkCount() {
    const result = await pool.query(`
        SELECT COUNT(*)::INTEGER AS count
        FROM document_chunks
    `);

    return result.rows[0].count;
}

export async function deleteChunksByDocumentId(documentId) {
    const result = await pool.query(
        `DELETE FROM document_chunks WHERE document_id = $1`,
        [documentId]
    );

    return result.rowCount;
}