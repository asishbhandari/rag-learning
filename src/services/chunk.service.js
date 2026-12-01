
export function chunkText(text, chunkSize = 500, overlap = 100) {
  if (chunkSize <= 0) {
    throw new Error("chunkSize must be greater than 0");
  }

  if (overlap < 0 || overlap >= chunkSize) {
    throw new Error("overlap must be >= 0 and < chunkSize");
  }

  const cleanText = text.replace(/\s+/g, " ").trim();

  if (!cleanText) return [];

  const chunks = [];
  let start = 0;

  while (start < cleanText.length) {
    const end = Math.min(start + chunkSize, cleanText.length);

    chunks.push(cleanText.slice(start, end));

    if (end === cleanText.length) break;

    start += chunkSize - overlap;
  }

  return chunks;
}
