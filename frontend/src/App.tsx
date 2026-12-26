import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import {
  FileText,
  Upload,
  Trash2,
  Send,
  PanelLeftClose,
  LoaderCircle,
  Plus,
  BookOpen,
  Sparkles,
  Bot,
  User,
  X,
} from "lucide-react";

import {
  askQuestion,
  deleteDocument,
  fetchDocuments,
  uploadDocument,
} from "./api/client";

import type {
  ChatMessage,
  DocumentItem,
  RetrievedChunk,
} from "./types";

function App() {
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [selectedDocument, setSelectedDocument] =
    useState<DocumentItem | null>(null);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [question, setQuestion] = useState("");

  const [loadingDocuments, setLoadingDocuments] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [sending, setSending] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [error, setError] = useState("");
  const [selectedSource, setSelectedSource] =
    useState<RetrievedChunk | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  async function loadDocuments() {
    try {
      setLoadingDocuments(true);
      setError("");

      const response = await fetchDocuments();

      setDocuments(response.documents);

      setSelectedDocument((current) => {
        if (current) {
          const updated = response.documents.find(
            (doc) => doc.documentId === current.documentId
          );

          if (updated) return updated;
        }

        return response.documents[0] || null;
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load documents"
      );
    } finally {
      setLoadingDocuments(false);
    }
  }

  useEffect(() => {
    void loadDocuments();
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages, sending]);

  function selectDocument(document: DocumentItem) {
    setSelectedDocument(document);
    setMessages([]);
    setSelectedSource(null);
    setError("");
  }

  async function handleUpload(file?: File) {
    if (!file) return;

    const extension = file.name.split(".").pop()?.toLowerCase();

    if (!["pdf", "txt"].includes(extension || "")) {
      setError("Please select a PDF or TXT file.");
      return;
    }

    try {
      setUploading(true);
      setError("");

      const response = await uploadDocument(file);

      await loadDocuments();

      setSelectedDocument(response.document);
      setMessages([]);
      setSelectedSource(null);

    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Upload failed"
      );
    } finally {
      setUploading(false);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  }

  async function handleDelete(document: DocumentItem) {
    const confirmed = window.confirm(
      `Delete "${document.title}" and all its indexed chunks?`
    );

    if (!confirmed) return;

    try {
      setDeletingId(document.documentId);
      setError("");

      await deleteDocument(document.documentId);

      setDocuments((current) =>
        current.filter(
          (item) => item.documentId !== document.documentId
        )
      );

      if (
        selectedDocument?.documentId === document.documentId
      ) {
        setSelectedDocument(null);
        setMessages([]);
        setSelectedSource(null);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Delete failed"
      );
    } finally {
      setDeletingId(null);
    }
  }

  async function handleSendMessage(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    const trimmedQuestion = question.trim();

    if (!trimmedQuestion || !selectedDocument || sending) {
      return;
    }

    const userMessage: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: trimmedQuestion,
    };

    setMessages((current) => [...current, userMessage]);
    setQuestion("");
    setSending(true);
    setError("");

    try {
      const response = await askQuestion(
        trimmedQuestion,
        selectedDocument.documentId
      );

      const chunks =
        response.retrievedChunks || response.sources || [];

      const assistantMessage: ChatMessage = {
        id: crypto.randomUUID(),
        role: "assistant",
        content: response.answer,
        sources: chunks,
      };

      setMessages((current) => [
        ...current,
        assistantMessage,
      ]);
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Failed to get answer";

      setError(errorMessage);

      setMessages((current) => [
        ...current,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content: `I couldn't process your question. ${errorMessage}`,
        },
      ]);
    } finally {
      setSending(false);
    }
  }

  function startNewChat() {
    setMessages([]);
    setSelectedSource(null);
    setError("");
  }

  return (
    <div className="flex h-screen overflow-hidden bg-white text-zinc-900">

      {/* LEFT SIDEBAR */}
      <aside className="flex w-72 shrink-0 flex-col border-r border-zinc-200 bg-zinc-50">

        <div className="flex h-16 items-center gap-3 border-b border-zinc-200 px-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-900 text-white">
            <Sparkles size={19} />
          </div>

          <div>
            <h1 className="text-sm font-semibold">RAG Assistant</h1>
            <p className="text-xs text-zinc-500">Document intelligence</p>
          </div>
        </div>

        <div className="p-4">
          <button
            onClick={startNewChat}
            disabled={!selectedDocument}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-zinc-900 px-3 py-2.5 text-sm font-medium text-white transition hover:bg-zinc-700 disabled:opacity-40"
          >
            <Plus size={17} />
            New chat
          </button>
        </div>

        <div className="flex items-center justify-between px-5 pb-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
            Your documents
          </p>

          <span className="text-xs text-zinc-400">
            {documents.length}
          </span>
        </div>

        <div className="flex-1 overflow-y-auto px-3">
          {loadingDocuments ? (
            <div className="flex items-center justify-center py-8 text-zinc-400">
              <LoaderCircle className="animate-spin" size={20} />
            </div>
          ) : documents.length === 0 ? (
            <div className="px-3 py-8 text-center">
              <FileText className="mx-auto mb-3 text-zinc-300" size={28} />
              <p className="text-sm font-medium text-zinc-600">
                No documents yet
              </p>
              <p className="mt-1 text-xs text-zinc-400">
                Upload a document to get started.
              </p>
            </div>
          ) : (
            <div className="space-y-1">
              {documents.map((document) => (
                <div
                  key={document.documentId}
                  className={`group flex items-center gap-2 rounded-lg px-3 py-3 transition ${
                    selectedDocument?.documentId === document.documentId
                      ? "bg-zinc-200"
                      : "hover:bg-zinc-100"
                  }`}
                >
                  <button
                    onClick={() => selectDocument(document)}
                    className="flex min-w-0 flex-1 items-center gap-3 text-left"
                  >
                    <FileText
                      size={18}
                      className="shrink-0 text-zinc-500"
                    />

                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">
                        {document.title}
                      </span>

                      <span className="text-xs text-zinc-400">
                        {document.totalChunks} chunks
                      </span>
                    </span>
                  </button>

                  <button
                    onClick={() => void handleDelete(document)}
                    disabled={deletingId === document.documentId}
                    title="Delete document"
                    className="rounded-md p-1.5 text-zinc-400 opacity-0 transition hover:bg-red-100 hover:text-red-600 group-hover:opacity-100 focus:opacity-100"
                  >
                    {deletingId === document.documentId ? (
                      <LoaderCircle size={15} className="animate-spin" />
                    ) : (
                      <Trash2 size={15} />
                    )}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="border-t border-zinc-200 p-4">
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.txt,application/pdf,text/plain"
            className="hidden"
            onChange={(event) =>
              void handleUpload(event.target.files?.[0])
            }
          />

          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-zinc-300 bg-white px-3 py-3 text-sm font-medium transition hover:bg-zinc-100 disabled:opacity-50"
          >
            {uploading ? (
              <LoaderCircle size={17} className="animate-spin" />
            ) : (
              <Upload size={17} />
            )}

            {uploading ? "Uploading and indexing..." : "Upload document"}
          </button>

          <p className="mt-2 text-center text-xs text-zinc-400">
            PDF or TXT · Maximum 10 MB
          </p>
        </div>
      </aside>

      {/* MAIN CHAT AREA */}
      <main className="flex min-w-0 flex-1 flex-col">

        <header className="flex h-16 shrink-0 items-center justify-between border-b border-zinc-200 px-6">
          <div className="min-w-0">
            {selectedDocument ? (
              <>
                <h2 className="truncate text-sm font-semibold">
                  {selectedDocument.title}
                </h2>
                <p className="text-xs text-zinc-500">
                  Ask questions about this document
                </p>
              </>
            ) : (
              <h2 className="text-sm font-semibold">
                Document workspace
              </h2>
            )}
          </div>

          <div className="flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            <span className="text-xs font-medium text-emerald-700">
              API connected
            </span>
          </div>
        </header>

        {error && (
          <div className="mx-6 mt-4 flex items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <span>{error}</span>
            <button onClick={() => setError("")}>
              <X size={16} />
            </button>
          </div>
        )}

        {!selectedDocument ? (
          <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
            <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-zinc-100">
              <BookOpen size={30} className="text-zinc-500" />
            </div>

            <h2 className="text-xl font-semibold">
              Your documents, ready to explore
            </h2>

            <p className="mt-2 max-w-md text-sm leading-6 text-zinc-500">
              Upload a PDF or TXT document. I'll index its content so you
              can ask questions and get answers grounded in the document.
            </p>

            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="mt-6 flex items-center gap-2 rounded-lg bg-zinc-900 px-5 py-3 text-sm font-medium text-white hover:bg-zinc-700"
            >
              <Upload size={17} />
              Upload your first document
            </button>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto">
              {messages.length === 0 ? (
                <div className="mx-auto flex h-full max-w-3xl flex-col items-center justify-center px-6 text-center">
                  <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-zinc-100">
                    <Sparkles size={26} className="text-zinc-600" />
                  </div>

                  <h2 className="text-2xl font-semibold tracking-tight">
                    What would you like to know?
                  </h2>

                  <p className="mt-2 max-w-lg text-sm leading-6 text-zinc-500">
                    Ask anything about{" "}
                    <span className="font-medium text-zinc-700">
                      {selectedDocument.title}
                    </span>
                    . Answers are generated using its indexed content.
                  </p>

                  <div className="mt-8 grid w-full max-w-xl gap-3 sm:grid-cols-2">
                    {[
                      "Summarize this document",
                      "Explain the key concepts",
                      "What are the important takeaways?",
                      "What limitations are discussed?",
                    ].map((suggestion) => (
                      <button
                        key={suggestion}
                        onClick={() => setQuestion(suggestion)}
                        className="rounded-xl border border-zinc-200 p-4 text-left text-sm text-zinc-600 transition hover:border-zinc-400 hover:bg-zinc-50"
                      >
                        {suggestion}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="mx-auto max-w-3xl space-y-8 px-6 py-8">
                  {messages.map((message) => (
                    <div key={message.id} className="flex gap-4">
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                          message.role === "assistant"
                            ? "bg-zinc-900 text-white"
                            : "bg-zinc-200 text-zinc-700"
                        }`}
                      >
                        {message.role === "assistant" ? (
                          <Bot size={18} />
                        ) : (
                          <User size={18} />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="mb-2 text-sm font-semibold">
                          {message.role === "assistant"
                            ? "RAG Assistant"
                            : "You"}
                        </p>

                        {message.role === "assistant" ? (
                          <div className="prose prose-sm max-w-none leading-7 text-zinc-700 prose-headings:text-zinc-900 prose-strong:text-zinc-900">
                            <ReactMarkdown>
                              {message.content}
                            </ReactMarkdown>
                          </div>
                        ) : (
                          <p className="whitespace-pre-wrap text-sm leading-7 text-zinc-700">
                            {message.content}
                          </p>
                        )}

                        {message.sources && message.sources.length > 0 && (
                          <div className="mt-5">
                            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">
                              Retrieved sources
                            </p>

                            <div className="flex flex-wrap gap-2">
                              {message.sources.map((source, index) => (
                                <button
                                  key={source.id || `${source.documentId}-${source.chunkIndex}-${index}`}
                                  onClick={() => setSelectedSource(source)}
                                  className="rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs font-medium text-zinc-600 hover:bg-zinc-50"
                                >
                                  <BookOpen
                                    size={13}
                                    className="mr-1 inline"
                                  />
                                  Source {index + 1}
                                  {typeof source.score === "number" &&
                                    ` · ${(source.score * 100).toFixed(0)}%`}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}

                  {sending && (
                    <div className="flex gap-4">
                      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-zinc-900 text-white">
                        <Bot size={18} />
                      </div>

                      <div className="pt-2 text-sm text-zinc-500">
                        <LoaderCircle
                          size={16}
                          className="mr-2 inline animate-spin"
                        />
                        Searching document and generating answer...
                      </div>
                    </div>
                  )}

                  <div ref={messagesEndRef} />
                </div>
              )}
            </div>

            {/* QUESTION INPUT */}
            <div className="shrink-0 border-t border-zinc-200 bg-white px-6 py-5">
              <form
                onSubmit={handleSendMessage}
                className="mx-auto flex max-w-3xl items-end gap-3 rounded-2xl border border-zinc-300 bg-white p-2 shadow-sm focus-within:border-zinc-500"
              >
                <textarea
                  value={question}
                  onChange={(event) => setQuestion(event.target.value)}
                  onKeyDown={(event) => {
                    if (
                      event.key === "Enter" &&
                      !event.shiftKey
                    ) {
                      event.preventDefault();
                      event.currentTarget.form?.requestSubmit();
                    }
                  }}
                  placeholder="Ask a question about your document..."
                  rows={1}
                  className="max-h-36 min-h-10 flex-1 resize-y bg-transparent px-3 py-2 text-sm outline-none placeholder:text-zinc-400"
                />

                <button
                  type="submit"
                  disabled={!question.trim() || sending}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-zinc-900 text-white transition hover:bg-zinc-700 disabled:opacity-30"
                  title="Send message"
                >
                  {sending ? (
                    <LoaderCircle size={18} className="animate-spin" />
                  ) : (
                    <Send size={17} />
                  )}
                </button>
              </form>

              <p className="mt-2 text-center text-xs text-zinc-400">
                Answers are generated from the selected document. Verify important information against its sources.
              </p>
            </div>
          </>
        )}
      </main>

      {/* SOURCE PANEL */}
      {selectedSource && (
        <aside className="fixed inset-y-0 right-0 z-20 flex w-full flex-col border-l border-zinc-200 bg-white shadow-xl sm:static sm:w-80 sm:shrink-0 sm:shadow-none">
          <div className="flex h-16 items-center justify-between border-b border-zinc-200 px-5">
            <div className="flex items-center gap-2">
              <BookOpen size={18} />
              <h3 className="text-sm font-semibold">Source details</h3>
            </div>

            <button
              onClick={() => setSelectedSource(null)}
              className="rounded-lg p-2 text-zinc-500 hover:bg-zinc-100"
            >
              <PanelLeftClose size={18} />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Document
            </p>

            <p className="mt-2 break-words text-sm font-medium">
              {selectedSource.documentTitle}
            </p>

            <div className="mt-6">
              <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Chunk index
              </p>
              <p className="mt-2 text-sm">
                {selectedSource.chunkIndex}
              </p>
            </div>

            {typeof selectedSource.score === "number" && (
              <div className="mt-6">
                <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                  Similarity score
                </p>
                <p className="mt-2 text-sm">
                  {(selectedSource.score * 100).toFixed(2)}%
                </p>
              </div>
            )}

            <div className="mt-6">
              <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Retrieved content
              </p>

              <div className="mt-3 whitespace-pre-wrap rounded-xl bg-zinc-50 p-4 text-sm leading-7 text-zinc-700">
                {selectedSource.content || "Source content was not returned by the API."}
              </div>
            </div>
          </div>
        </aside>
      )}
    </div>
  );
}

export default App;