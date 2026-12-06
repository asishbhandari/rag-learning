
import assert from "node:assert/strict";
import { generateText } from "../providers/llm/llm.factory.js";

const answer = await generateText({
  systemPrompt: "You are a helpful technical assistant. Answer briefly.",
  userPrompt: "What is a MongoDB index?",
});

assert.equal(typeof answer, "string");
assert.ok(answer.trim().length > 0);

console.log("\n========== LLM PROVIDER TEST ==========");
console.log("Generated answer:", answer);
console.log("\nLLM provider test passed!");
