import * as postgresRepository from "./postgres.repository.js";
import * as qdrantRepository from "./qdrant.repository.js";

const VECTOR_DATABASE = (
  process.env.VECTOR_DATABASE || "qdrant"
).toLowerCase();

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

export const saveChunks = (...args) =>
  selectedRepository.saveChunks(...args);

export const searchSimilarChunks = (...args) =>
  selectedRepository.searchSimilarChunks(...args);

export const deleteChunksByDocumentId = (...args) =>
  selectedRepository.deleteChunksByDocumentId(...args);

export const listDocuments = (...args) =>
  selectedRepository.listDocuments(...args);

export const getDocumentById = (...args) =>
  selectedRepository.getDocumentById(...args);