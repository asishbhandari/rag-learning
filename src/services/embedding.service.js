// import OpenAI from "openai";
// import "dotenv/config";

// const openai = new OpenAI({
//     apiKey: process.env.OPENAI_API_KEY
// })

// const EMBEDDING_MODEL = "text-embedding-3-small";

// export async function generateEmbedding(text) {
//     const response = await  openai.embeddings.create({
//         model: EMBEDDING_MODEL,
//         input: text
//     });

//     return response.data[0].embedding;
// }

// export async function generateEmbeddings(texts) {
//     if(!texts.length) return [];

//     const response = await openai.embeddings.create({
//         model: EMBEDDING_MODEL,
//         input: texts
//     });

//     const sorted = [...response.data].sort(
//         (a, b) => a.index - b.index
//     );

//     return sorted.map(item => item.embedding);
// }


//======================== Ollama ============
import "dotenv/config";

const OLLAMA_BASE_URL = process.env.OLLAMA_BASE_URL || "http://localhost:11434";
const EMBEDDING_MODEL = process.env.EMBEDDING_MODEL || "nomic-embed-text";

export async function generateEmbedding(text) {
    // 1. Validate input
    if (typeof text !== "string" || !text.trim()) {
        throw new Error("Text must be a non-empty string");
    }

    try {
        // 2. Call Ollama's embedding API
        const response = await fetch(`${OLLAMA_BASE_URL}/api/embed`, {
            method: "POST",
            headers: {
                'Content-Type': "application/json"
            },
            body: JSON.stringify({
                model: EMBEDDING_MODEL,
                input: text,
            }),
        });

        // 3. Handle HTTP errors
        if(!response.ok){
            const errorBody= await response.text();
            throw new Error(`Ollama API error (${response.status}): ${errorBody}`);
        }

        // 4. Parse JSON response
        const data = await response.json();

        // 5. Extract the vector
        const embedding = data.embeddings?.[0];

        if (!Array.isArray(embedding) || embedding.length === 0) {
        throw new Error("Ollama returned an invalid embedding");
        }

        return embedding;
    } catch (error) {
        throw new Error(`Embedding generation failed: ${error.message}`);
    }
}