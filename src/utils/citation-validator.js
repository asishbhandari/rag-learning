
export function validateCitations(answer, retrievedChunks) {
  if (typeof answer !== "string" || !answer.trim()) {
    throw new Error("Answer must be a non-empty string");
  }

  if (!Array.isArray(retrievedChunks)) {
    throw new Error("Retrieved chunks must be an array");
  }

  const validSourceNumbers = new Set(
    retrievedChunks.map((_, index) => index + 1)
  );

  const citationMatches = [
    ...answer.matchAll(/\[Source\s+(\d+)\]/gi)
  ];

  const invalidCitations = [];

  for (const match of citationMatches) {
    const sourceNumber = Number(match[1]);

    if (!validSourceNumbers.has(sourceNumber)) {
      invalidCitations.push(sourceNumber);
    }
  }

  return {
    isValid: invalidCitations.length === 0,
    invalidCitations: [...new Set(invalidCitations)],
    totalCitations: citationMatches.length,
  };
}
