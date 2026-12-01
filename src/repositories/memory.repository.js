
const chunks = [];

export function saveChunks(newChunks) {
  chunks.push(...newChunks);
  return newChunks;
}

export function getAllChunks() {
  return chunks;
}

export function getChunkCount() {
  return chunks.length;
}

export function clearChunks() {
  chunks.length = 0;
}
