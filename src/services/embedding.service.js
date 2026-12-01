import OpenAI from "openai";
import "dotenv/config";

const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY
})

const EMBEDDING_MODEL = "text-embedding-3-small";

export async function generateEmbedding(text) {
    const response = await  openai.embeddings.create({
        model: EMBEDDING_MODEL,
        input: text
    });

    return response.data[0].embedding;
}

export async function generateEmbeddings(texts) {
    if(!texts.length) return [];

    const response = await openai.embeddings.create({
        model: EMBEDDING_MODEL,
        input: texts
    });

    const sorted = [...response.data].sort(
        (a, b) => a.index - b.index
    );

    return sorted.map(item => item.embedding);
}