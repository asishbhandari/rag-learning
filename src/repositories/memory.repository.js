
export class MemoryVectorRepository {
  constructor() {
    this.chunks = [];
  }

  async insertChunks(chunks) {
    this.chunks.push(...chunks);
    return chunks.length;
  }

  async getAllChunks() {
    return this.chunks;
  }

  async searchSimilar(queryEmbedding, topK = 5) {
    // We'll implement this after cosine similarity.
  }

  async deleteByDocumentId(documentId) {
    const before = this.chunks.length;

    this.chunks = this.chunks.filter(
      chunk => chunk.documentId !== documentId
    );

    return before - this.chunks.length;
  }

  async clear() {
    this.chunks = [];
  }
}
