
export function chunkText(text, chunkSize = 500, overlap = 100) {
  if (typeof text !== "string" || !text.trim()) {
    throw new Error("Text must be a non-empty string");
  }
  if (chunkSize <= 0 || overlap < 0 || overlap >= chunkSize) {
    throw new Error("Invalid chunkSize or overlap");
  }

  const chunks = [];
  const step = chunkSize - overlap;
  
  let start = 0;
  let chunkIndex = 0;

  while (start < text.length){
    const end = Math.min(start + chunkSize, text.length);

    const content = text.slice(start, end).trim();
    if (content) {
      chunks.push({
        chunkIndex,
        content,
        start,
        end,
      });

      chunkIndex++;
    }
    start += step;
  }

  return chunks;
}
