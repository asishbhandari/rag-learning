import { vectorConfig } from "../config/ai.config.js";
import * as postgresRepository from "./postgres.repository.js";
import * as qdrantRepository from "./qdrant.repository.js";

const VECTOR_DATABASE = vectorConfig.database;
const repositories = { postgres: postgresRepository, qdrant: qdrantRepository };
const selectedRepository = repositories[VECTOR_DATABASE];

if (!selectedRepository) {
  throw new Error(`Unsupported vector database: ${VECTOR_DATABASE}. Supported: ${Object.keys(repositories).join(", ")}`);
}

const REQUIRED = [
  "ensureReady", "saveChunks", "searchSimilarChunks", "deleteChunksByDocumentId",
  "deleteExpiredChunks", "listDocuments", "getDocumentById", "documentExists",
];
const missing = REQUIRED.filter((fn) => typeof selectedRepository[fn] !== "function");
if (missing.length) throw new Error(`${VECTOR_DATABASE} repository is missing: ${missing.join(", ")}`);

console.log(`Vector database selected: ${VECTOR_DATABASE}`);

export const ensureReady = (...a) => selectedRepository.ensureReady(...a);
export const saveChunks = (...a) => selectedRepository.saveChunks(...a);
export const searchSimilarChunks = (...a) => selectedRepository.searchSimilarChunks(...a);
export const deleteChunksByDocumentId = (...a) => selectedRepository.deleteChunksByDocumentId(...a);
export const deleteExpiredChunks = (...a) => selectedRepository.deleteExpiredChunks(...a);
export const listDocuments = (...a) => selectedRepository.listDocuments(...a);
export const getDocumentById = (...a) => selectedRepository.getDocumentById(...a);
export const documentExists = (...a) => selectedRepository.documentExists(...a);