import { aiConfig } from "../../config/ai.config.js";

const DIMS = aiConfig.embedding.dimensions;

function hash(word) {
  let h = 2166136261;
  for (let i = 0; i < word.length; i++) { h ^= word.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

function embed(text) {
  const v = new Array(DIMS).fill(0);
  for (const word of text.toLowerCase().match(/[a-z0-9]+/g) || []) v[hash(word) % DIMS] += 1;
  const norm = Math.hypot(...v) || 1;
  return v.map((x) => x / norm);
}

export async function generateEmbeddings(texts) {
  if (!Array.isArray(texts) || texts.length === 0) throw new Error("Texts must be a non-empty array");
  return texts.map(embed);
}

export async function generateEmbedding(text) {
  if (typeof text !== "string" || !text.trim()) throw new Error("Text must be a non-empty string");
  return embed(text);
}