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


export async function searchSimilarChunks(queryEmbedding, topK = 3, filters = {}) {
    if (!Array.isArray(queryEmbedding) || queryEmbedding.length !== 768) {
        throw new Error("Query embedding must contain 768 dimensions");
    }

    if (!Number.isInteger(topK) || topK <= 0) {
        throw new Error("topK must be a positive integer");
    }

    if (
        filters === null ||
        typeof filters !== "object" ||
        Array.isArray(filters)
    ) {
        throw new Error("Filters must be an object");
    }

    const conditions = [];
    const values = [JSON.stringify(queryEmbedding)];

    // Optional document filter
    if (filters.documentId) {
        values.push(filters.documentId);
        conditions.push(`document_id = $${values.length}`);
    }

    // Optional title filter
    if (filters.documentTitle) {
        values.push(filters.documentTitle);
        conditions.push(`document_title = $${values.length}`);
    }

    values.push(topK);
    
    const whereClause = conditions.length
        ? `WHERE ${conditions.join(" AND ")}`
        : "";
        
    const query = `
        SELECT
            id,
            document_id,
            document_title,
            chunk_index,
            content,
            1 - (embedding <=> $1::vector) AS score
        FROM document_chunks
        ${whereClause}
        ORDER BY embedding <=> $1::vector ASC
        LIMIT $${values.length}
    `;

    const result = await pool.query(query, values);

    return result.rows.map((row) => ({
        id: row.id,
        documentId: row.document_id,
        documentTitle: row.document_title,
        chunkIndex: row.chunk_index,
        content: row.content,
        score: Number(row.score),
    }));
}


export async function listDocuments() {
    const query=`
        SELECT 
            document_id,
            document_title,
            COUNT(*)::INTEGER AS total_chunks,
            MIN(created_at) AS created_at
        FROM document_chunks
        GROUP BY document_id, document_title
        ORDER BY created_at DESC
    `;

    const { rows } = await pool.query(query);
    const row = rows[0];
    if (!row) return null;

    return {
        documentId: row.document_id,
        title: row.document_title,
        totalChunks: row.total_chunks,
        createdAt: row.created_at,
    };
}