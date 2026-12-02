
import assert from "node:assert/strict";
import { cosineSimilarity } from "../utils/cosineSimilarity.js";

// Same direction
assert.ok(Math.abs(cosineSimilarity([1, 2], [2, 4]) - 1) < 1e-10);

// Opposite directions
assert.ok(Math.abs(cosineSimilarity([1, 0], [-1, 0]) + 1) < 1e-10);

// Perpendicular directions
assert.ok(Math.abs(cosineSimilarity([1, 0], [0, 1]) - 0) < 1e-10);

// Different dimensions
assert.throws(() => cosineSimilarity([1, 2], [1, 2, 3]));

// Empty vectors
assert.throws(() => cosineSimilarity([], []));

// Zero vectors
assert.throws(() => cosineSimilarity([0, 0], [1, 2]));

console.log("All cosine similarity tests passed!");
