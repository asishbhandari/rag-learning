export interface DocumentItem {
  documentId: string;
  title: string;
  totalChunks: number;
  createdAt: string | null;
}

export interface DocumentsResponse {
  total: number;
  documents: DocumentItem[];
}

export interface RetrievedChunk {
  id?: string;
  documentId: string;
  documentTitle: string;
  chunkIndex: number;
  content: string;
  score?: number;
}

export interface ChatResponse {
  documentId: string;
  question: string;
  answer: string;
  sources?: RetrievedChunk[];
  retrievedChunks?: RetrievedChunk[];
  citationValidation?: unknown;
  semanticCitationVerification?: unknown;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources?: RetrievedChunk[];
}