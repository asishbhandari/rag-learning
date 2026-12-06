
import assert from "node:assert/strict";
import { validateCitations } from "../utils/citation-validator.js";

// Mock retrieved chunks
const retrievedChunks = [
  { content: "MongoDB indexes improve read performance." },
  { content: "Indexes consume additional disk storage." },
  { content: "Indexes can slow down write operations." },
];

// Test 1: All citations reference existing sources
{
  const answer = `
    MongoDB indexes improve read performance. [Source 1]
    Indexes consume additional storage. [Source 2]
    Indexes can slow down writes. [Source 3]
  `;

  const result = validateCitations(answer, retrievedChunks);

  assert.equal(result.isValid, true);
  assert.deepEqual(result.invalidCitations, []);
  assert.equal(result.totalCitations, 3);
}

// Test 2: Citation references a nonexistent source
{
  const answer = `
    MongoDB indexes improve read performance. [Source 1]
    Indexes improve write performance. [Source 5]
  `;

  const result = validateCitations(answer, retrievedChunks);

  assert.equal(result.isValid, false);
  assert.deepEqual(result.invalidCitations, [5]);
  assert.equal(result.totalCitations, 2);
}

// Test 3: Same invalid citation appears multiple times
{
  const answer = `
    First claim. [Source 5]
    Second claim. [Source 5]
    Third claim. [Source 1]
  `;

  const result = validateCitations(answer, retrievedChunks);

  assert.equal(result.isValid, false);
  assert.deepEqual(result.invalidCitations, [5]);
  assert.equal(result.totalCitations, 3);
}

// Test 4: Answer contains no citations
{
  const answer = "MongoDB indexes improve read performance.";

  const result = validateCitations(answer, retrievedChunks);

  assert.equal(result.isValid, true);
  assert.deepEqual(result.invalidCitations, []);
  assert.equal(result.totalCitations, 0);
}

console.log("All citation-validator tests passed!");
