export function createOpenAICompatibleEmbedder({ baseUrl, apiKey, model, dimensions, batchSize = 32, timeoutMs = 60_000, name = "embeddings" }) {
  const url = `${baseUrl.replace(/\/$/, "")}/embeddings`;

  async function embedBatch(texts) {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {}),
      },
      body: JSON.stringify({ model, input: texts }),
      signal: AbortSignal.timeout(timeoutMs),
    });

    if (!response.ok) {
      const body = await response.text();
      throw new Error(`${name} API error (${response.status}): ${body.slice(0, 500)}`);
    }

    const data = await response.json();
    const vectors = (data.data || []).sort((a, b) => a.index - b.index).map((d) => d.embedding);

    if (vectors.length !== texts.length) {
      throw new Error(`${name} returned ${vectors.length} embeddings for ${texts.length} texts`);
    }
    for (const v of vectors) {
      if (!Array.isArray(v) || v.length !== dimensions) {
        throw new Error(`${name} returned a ${v?.length}-dim vector but EMBEDDING_DIMENSIONS=${dimensions}`);
      }
    }
    return vectors;
  }

  async function generateEmbeddings(texts) {
    if (!Array.isArray(texts) || texts.length === 0) throw new Error("Texts must be a non-empty array");
    if (texts.some((t) => typeof t !== "string" || !t.trim())) throw new Error("Every text must be a non-empty string");
    const results = [];
    for (let i = 0; i < texts.length; i += batchSize) {
      results.push(...(await embedBatch(texts.slice(i, i + batchSize))));
    }
    return results;
  }

  async function generateEmbedding(text) {
    if (typeof text !== "string" || !text.trim()) throw new Error("Text must be a non-empty string");
    const [vector] = await generateEmbeddings([text]);
    return vector;
  }

  return { generateEmbedding, generateEmbeddings };
}