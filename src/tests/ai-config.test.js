
import assert from "node:assert/strict";
import { aiConfig } from "../config/ai.config.js";

console.log("========== AI CONFIGURATION ==========");

console.log("LLM Provider:", aiConfig.llm.provider);
console.log("LLM Model:", aiConfig.llm.model);

console.log("Embedding Provider:", aiConfig.embedding.provider);
console.log("Embedding Model:", aiConfig.embedding.model);

assert.equal(aiConfig.llm.provider, "ollama");
assert.equal(aiConfig.llm.model, "qwen2.5:3b");

assert.equal(aiConfig.embedding.provider, "ollama");
assert.equal(aiConfig.embedding.model, "nomic-embed-text");

assert.ok(aiConfig.providers.ollama.baseUrl);

console.log("\nAI configuration test passed!");
