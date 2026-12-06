const QDRANT_URL = process.env.QDRANT_URL || "http://localhost:6333";

const COLLECTION = "rag_document_chunks";

async function qdrantRequest(path, options = {}) {
  const response = await fetch(`${QDRANT_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  });
  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      `Qdrant API error (${response.status}): ${JSON.stringify(data)}`
    );
  }

  return data;
}

// Store document chunks in Qdrant.
export async function saveChunks(chunks) {
  if (!Array.isArray(chunks) || chunks.length === 0) {
    throw new Error("Chunks must be a non-empty array");
  }

  const points = chunks.map((chunk) => {
    if (!Array.isArray(chunk.embedding) || chunk.embedding.length !== 768) {
      throw new Error("Embedding must contain 768 dimensions");
    }

    return {
      id: chunk.id,
      vector: chunk.embedding,
      payload: {
        documentId: chunk.documentId,
        documentTitle: chunk.documentTitle,
        chunkIndex: chunk.chunkIndex,
        content: chunk.content,
        start: chunk.start,
        end: chunk.end,
        createdAt: chunk.createdAt,
      },
    };
  });

  await qdrantRequest(
    `/collections/${COLLECTION}/points?wait=true`,
    {
      method: "PUT",
      body: JSON.stringify({ points }),
    }
  );

  return chunks;
}

// Search for semantically similar chunks.
export async function searchSimilarChunks(queryEmbedding, topK = 3, filters = {}) {
  if ( !Array.isArray(queryEmbedding) || queryEmbedding.length !== 768 ) {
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

  // Build Qdrant payload filters
  const must = [];

  if (filters.documentId) {
    must.push({
      key: "documentId",
      match: {
        value: filters.documentId,
      },
    });
  }

  if (filters.documentTitle) {
    must.push({
      key: "documentTitle",
      match: {
        value: filters.documentTitle,
      },
    });
  }


  const data = await qdrantRequest(
    `/collections/${COLLECTION}/points/query`,
    {
      method: "POST",
      body: JSON.stringify({
        query: queryEmbedding,
        limit: topK,
        with_payload: true,
        ...(must.length > 0
          ? {
              filter: {
                must,
              },
            }
          : {}),
      }),
    }
  );

  return data.result.points.map((point) => ({
    id: point.id,
    documentId: point.payload.documentId,
    documentTitle: point.payload.documentTitle,
    chunkIndex: point.payload.chunkIndex,
    content: point.payload.content,
    score: point.score,
  }));
}

export async function deleteChunksByDocumentId(documentId) {
  if (!documentId) {
    throw new Error("Document ID is required");
  }

  return qdrantRequest(
    `/collections/${COLLECTION}/points/delete?wait=true`,
    {
      method: "POST",
      body: JSON.stringify({
        filter: {
          must: [
            {
              key: "documentId",
              match: {
                value: documentId,
              },
            },
          ],
        },
      }),
    }
  );
}