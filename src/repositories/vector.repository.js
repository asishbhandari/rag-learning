import * as postgresRepository from "./postgres.repository.js";
import * as qdrantRepository from "./qdrant.repository.js";

const VECTOR_DATABASE = ( process.env.VECTOR_DATABASE || "qdrant").toLowerCase();

const repositories = {
  postgres: postgresRepository,
  qdrant: qdrantRepository,
};

const selectedRepository = repositories[VECTOR_DATABASE];

if (!selectedRepository) {
  throw new Error(
    `Unsupported vector database: ${VECTOR_DATABASE}. ` +
    `Supported databases: ${Object.keys(repositories).join(", ")}`
  );
}

console.log(`Vector database selected: ${VECTOR_DATABASE}`);

export const saveChunks = selectedRepository.saveChunks;
export const searchSimilarChunks = selectedRepository.searchSimilarChunks;
export const deleteChunksByDocumentId = selectedRepository.deleteChunksByDocumentId;