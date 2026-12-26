import { aiConfig, vectorConfig } from "../config/ai.config.js";

const { url: QDRANT_URL, apiKey: QDRANT_API_KEY, collection: COLLECTION } = vectorConfig.qdrant;
const DIMENSIONS = aiConfig.embedding.dimensions;

async function qdrantRequest(path, options = {}) {
  const response = await fetch(`${QDRANT_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(QDRANT_API_KEY ? { "api-key": QDRANT_API_KEY } : {}),
      ...options.headers,
    },
    signal: AbortSignal.timeout(30_000),
  });

  const text = await response.text();
  const data = text ? JSON.parse(text) : {};
  if (!response.ok) throw new Error(`Qdrant API error (${response.status}): ${text.slice(0, 500)}`);
  return data;
}

const ownerAndDoc = ({ ownerId, documentId }) => {
  const must = [];
  if (ownerId) must.push({ key: "ownerId", match: { value: ownerId } });
  if (documentId) must.push({ key: "documentId", match: { value: documentId } });
  return must;
};

export async function ensureReady() {
  const { result } = await qdrantRequest(`/collections/${COLLECTION}/exists`);

  if (!result?.exists) {
    console.log(`Creating Qdrant collection "${COLLECTION}" (${DIMENSIONS} dims, Cosine)`);
    await qdrantRequest(`/collections/${COLLECTION}`, {
      method: "PUT",
      body: JSON.stringify({ vectors: { size: DIMENSIONS, distance: "Cosine" } }),
    });
  } else {
    const info = await qdrantRequest(`/collections/${COLLECTION}`);
    const size = info.result?.config?.params?.vectors?.size;
    if (size && size !== DIMENSIONS) {
      throw new Error(
        `Collection "${COLLECTION}" has ${size}-dim vectors but EMBEDDING_DIMENSIONS=${DIMENSIONS}. ` +
          `Use a different QDRANT_COLLECTION for this embedding model.`
      );
    }
  }

  for (const [field_name, field_schema] of [["ownerId", "keyword"], ["documentId", "keyword"], ["createdAt", "datetime"]]) {
    await qdrantRequest(`/collections/${COLLECTION}/index?wait=true`, {
      method: "PUT",
      body: JSON.stringify({ field_name, field_schema }),
    });
  }
}

export async function saveChunks(chunks) {
  if (!Array.isArray(chunks) || chunks.length === 0) throw new Error("Chunks must be a non-empty array");

  const points = chunks.map((chunk) => {
    if (!Array.isArray(chunk.embedding) || chunk.embedding.length !== DIMENSIONS) {
      throw new Error(`Embedding must contain ${DIMENSIONS} dimensions`);
    }
    return {
      id: chunk.id,
      vector: chunk.embedding,
      payload: {
        ownerId: chunk.ownerId,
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

  for (let i = 0; i < points.length; i += 100) {
    await qdrantRequest(`/collections/${COLLECTION}/points?wait=true`, {
      method: "PUT",
      body: JSON.stringify({ points: points.slice(i, i + 100) }),
    });
  }
  return chunks;
}

export async function searchSimilarChunks(queryEmbedding, topK = 3, filters = {}) {
  if (!Array.isArray(queryEmbedding) || queryEmbedding.length !== DIMENSIONS) {
    throw new Error(`Query embedding must contain ${DIMENSIONS} dimensions`);
  }
  if (!Number.isInteger(topK) || topK <= 0) throw new Error("topK must be a positive integer");
  if (filters === null || typeof filters !== "object" || Array.isArray(filters)) {
    throw new Error("Filters must be an object");
  }

  const must = ownerAndDoc(filters);
  if (filters.documentTitle) must.push({ key: "documentTitle", match: { value: filters.documentTitle } });

  const data = await qdrantRequest(`/collections/${COLLECTION}/points/query`, {
    method: "POST",
    body: JSON.stringify({
      query: queryEmbedding,
      limit: topK,
      with_payload: true,
      ...(must.length ? { filter: { must } } : {}),
    }),
  });

  return data.result.points.map((point) => ({
    id: point.id,
    documentId: point.payload.documentId,
    documentTitle: point.payload.documentTitle,
    chunkIndex: point.payload.chunkIndex,
    content: point.payload.content,
    score: point.score,
  }));
}

export async function deleteChunksByDocumentId(documentId, ownerId) {
  if (!documentId) throw new Error("Document ID is required");
  return qdrantRequest(`/collections/${COLLECTION}/points/delete?wait=true`, {
    method: "POST",
    body: JSON.stringify({ filter: { must: ownerAndDoc({ ownerId, documentId }) } }),
  });
}

export async function deleteExpiredChunks(before) {
  return qdrantRequest(`/collections/${COLLECTION}/points/delete?wait=true`, {
    method: "POST",
    body: JSON.stringify({ filter: { must: [{ key: "createdAt", range: { lt: before.toISOString() } }] } }),
  });
}

async function scrollPoints(filters = {}) {
  const points = [];
  let offset;
  const must = ownerAndDoc(filters);

  do {
    const body = {
      limit: 256,
      with_payload: ["documentId", "documentTitle", "createdAt"], // skip chunk text
      with_vector: false,
      ...(offset !== undefined ? { offset } : {}),
      ...(must.length ? { filter: { must } } : {}),
    };
    const { result } = await qdrantRequest(`/collections/${COLLECTION}/points/scroll`, {
      method: "POST",
      body: JSON.stringify(body),
    });
    points.push(...(result?.points || []));
    offset = result?.next_page_offset;
  } while (offset !== undefined && offset !== null);

  return points;
}

function groupPointsIntoDocuments(points) {
  const documents = new Map();
  for (const point of points) {
    const p = point.payload || {};
    if (!p.documentId) continue;
    if (!documents.has(p.documentId)) {
      documents.set(p.documentId, {
        documentId: p.documentId,
        title: p.documentTitle || "Untitled document",
        totalChunks: 0,
        createdAt: p.createdAt || null,
      });
    }
    const doc = documents.get(p.documentId);
    doc.totalChunks += 1;
    if (p.createdAt && (!doc.createdAt || new Date(p.createdAt) < new Date(doc.createdAt))) {
      doc.createdAt = p.createdAt;
    }
  }
  return [...documents.values()].sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
}

export async function listDocuments(ownerId) {
  return groupPointsIntoDocuments(await scrollPoints({ ownerId }));
}

export async function getDocumentById(documentId, ownerId) {
  if (!documentId) throw new Error("documentId is required");
  const documents = groupPointsIntoDocuments(await scrollPoints({ documentId, ownerId }));
  return documents[0] || null;
}

export async function documentExists(documentId, ownerId) {
  const { result } = await qdrantRequest(`/collections/${COLLECTION}/points/count`, {
    method: "POST",
    body: JSON.stringify({ filter: { must: ownerAndDoc({ ownerId, documentId }) }, exact: true }),
  });
  return (result?.count || 0) > 0;
}