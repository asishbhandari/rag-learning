import {generateEmbedding} from "../services/embedding.service.js";

async function testEmbedding() {
    const text = "MongoDB indexing improves query performance";

    const embedding = await generateEmbedding(text);
    console.log("Embedding generated successfully!");
    console.log("Vector dimensions:", embedding.length);
    console.log("First 5 values:", embedding.slice(0, 5))
}

testEmbedding().catch((error) => {
    console.error(error);
})