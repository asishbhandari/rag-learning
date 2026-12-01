
import OpenAI from "openai";
import "dotenv/config";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

export async function generateAnswer(question, retrievedChunks) {
    const context = retrievedChunks
        .map((chunk, index) => {
        return `
            Source ${index + 1}: ${chunk.documentTitle}
            Relevance score: ${chunk.score?.toFixed(3) ?? "N/A"}
            Content:
            ${chunk.text}
            `;
        })
        .join("\n\n");

    const response = await openai.responses.create({
        model: "gpt-4.1-mini",
        instructions: `
        You are a technical knowledge assistant.

        Answer the user's question using the provided context.
        Do not make up facts that are not supported by the context.
        If the context does not contain the answer, clearly say
        that you could not find the answer in the available documents.

        Explain clearly and concisely.
        `,
            input: `
        Context:
        ${context}

        User question:
        ${question}
        `
    });

    return response.output_text;
}
