import { chunkText } from "../services/chunk.service.js";
import assert from "node:assert/strict";

const text = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

const chunks = chunkText(text, 10, 3);

assert.equal(chunks.length, 4);
assert.equal(chunks[0].content, "ABCDEFGHIJ");
assert.equal(chunks[1].content, "HIJKLMNOPQ");
assert.equal(chunks[2].content, "OPQRSTUVWX");
assert.equal(chunks[3].content, "VWXYZ");

assert.equal(chunks[0].content.slice(-3), chunks[1].content.slice(0, 3));
assert.equal(chunks[0].chunkIndex, 0);
assert.equal(chunks[3].chunkIndex, 3);

assert.throws(() => chunkText("Hello", 10, 10));
assert.throws(() => chunkText(""));
assert.throws(() => chunkText("Hello", 0, 0));

console.log("All chunking tests passed!");