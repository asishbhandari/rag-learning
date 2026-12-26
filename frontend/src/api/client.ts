import type { ChatResponse, DocumentItem, DocumentsResponse } from "../types";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:3000";
const SESSION_KEY = "rag-session-id";

function getSessionId(): string {
  try {
    let id = localStorage.getItem(SESSION_KEY);
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem(SESSION_KEY, id);
    }
    return id;
  } catch {
    const g = globalThis as { __ragSession?: string };
    return (g.__ragSession ??= crypto.randomUUID());
  }
}

function apiFetch(path: string, init: RequestInit = {}) {
  const headers = new Headers(init.headers);
  headers.set("X-Session-Id", getSessionId());
  return fetch(`${API_BASE_URL}${path}`, { ...init, headers });
}

async function handleResponse<T>(response: Response): Promise<T> {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Something went wrong");
  return data as T;
}

export async function fetchDocuments(): Promise<DocumentsResponse> {
  return handleResponse<DocumentsResponse>(await apiFetch("/api/documents"));
}

export async function uploadDocument(file: File): Promise<{ document: DocumentItem; message: string }> {
  const formData = new FormData();
  formData.append("file", file);
  return handleResponse(await apiFetch("/api/documents/upload", { method: "POST", body: formData }));
}

export async function deleteDocument(documentId: string): Promise<void> {
  await handleResponse(await apiFetch(`/api/documents/${documentId}`, { method: "DELETE" }));
}

export async function askQuestion(question: string, documentId: string): Promise<ChatResponse> {
  return handleResponse<ChatResponse>(
    await apiFetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question, documentId }),
    })
  );
}