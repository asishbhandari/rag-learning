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

async function getAllDocumentPoints(documentId = null) {
  const points = [];
  let offset;

  do {
    const body = {
      limit: 256,
      with_payload: true,
      with_vector: false,
    };

    if (offset !== undefined) {
      body.offset = offset;
    }

    if (documentId) {
      body.filter = {
        must: [
          {
            key: "documentId",
            match: { value: documentId },
          },
        ],
      };
    }

    const response = await qdrantRequest(
      `/collections/${COLLECTION}/points/scroll`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }
    );

    const result = response.result;

    points.push(...(result?.points || []));
    offset = result?.next_page_offset;
  } while (offset !== undefined && offset !== null);

  return points;
}

function groupPointsIntoDocuments(points) {
  const documents = new Map();

  for (const point of points) {
    const payload = point.payload || {};
    const documentId = payload.documentId;

    if (!documentId) continue;

    if (!documents.has(documentId)) {
      documents.set(documentId, {
        documentId,
        title: payload.documentTitle || "Untitled document",
        totalChunks: 0,
        createdAt: payload.createdAt || null,
      });
    }

    const document = documents.get(documentId);
    document.totalChunks += 1;

    if (
      payload.createdAt &&
      (!document.createdAt ||
        new Date(payload.createdAt) < new Date(document.createdAt))
    ) {
      document.createdAt = payload.createdAt;
    }
  }

  return [...documents.values()].sort(
    (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
  );
}

export async function listDocuments() {
  const points = await getAllDocumentPoints();
  return groupPointsIntoDocuments(points);
}

export async function getDocumentById(documentId) {
  if (!documentId) {
    throw new Error("documentId is required");
  }

  const points = await getAllDocumentPoints(documentId);
  const documents = groupPointsIntoDocuments(points);

  return documents[0] || null;
}