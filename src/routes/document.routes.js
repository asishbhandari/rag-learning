import express from "express";
import multer from "multer";
import path from "node:path";
import { PDFParse } from "pdf-parse";

import { appConfig } from "../config/ai.config.js";
import { requireSession } from "../middleware/session.js";
import { uploadLimiter } from "../middleware/rate-limit.js";
import { ingestDocument } from "../services/ingestion.service.js";
import { listDocuments, getDocumentById, deleteChunksByDocumentId } from "../repositories/vector.repository.js";

const router = express.Router();
router.use(requireSession);

const upload = multer({
  storage: multer.memoryStorage(), // never write to disk: Render's free disk is wiped on restart
  limits: { fileSize: appConfig.maxUploadMb * 1024 * 1024 },
  fileFilter: (req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();
    if (![".pdf", ".txt"].includes(extension)) return callback(new Error("Only PDF and TXT files are supported"));
    callback(null, true);
  },
});

async function extractTextFromFile(file) {
  const extension = path.extname(file.originalname).toLowerCase();
  if (extension === ".txt") return file.buffer.toString("utf-8");

  if (extension === ".pdf") {
    if (file.buffer.subarray(0, 5).toString() !== "%PDF-") throw new Error("The uploaded file is not a valid PDF");
    const parser = new PDFParse({ data: file.buffer });
    try {
      const result = await parser.getText();
      return result.text || "";
    } finally {
      await parser.destroy();
    }
  }
  throw new Error("Unsupported file type");
}

router.post("/upload", uploadLimiter, upload.single("file"), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: "Please upload a PDF or TXT file using the 'file' field" });

    const existing = await listDocuments(req.ownerId);
    if (existing.length >= appConfig.maxDocumentsPerSession) {
      return res.status(429).json({
        error: `Demo limit: max ${appConfig.maxDocumentsPerSession} documents. Delete one to upload another.`,
      });
    }

    const text = await extractTextFromFile(req.file);
    if (!text.trim()) {
      return res.status(400).json({ error: "No readable text found. Scanned PDFs without a text layer are not supported yet." });
    }

    const title = path.basename(req.file.originalname, path.extname(req.file.originalname)).trim();
    const document = await ingestDocument({ title, text, ownerId: req.ownerId });
    return res.status(201).json({ message: "Document uploaded and indexed successfully", document });
  } catch (error) {
    console.error("Document upload failed:", error);
    return res.status(400).json({ error: error.message || "Document upload failed" });
  }
});

router.get("/", async (req, res) => {
  try {
    const documents = await listDocuments(req.ownerId);
    return res.json({ total: documents.length, documents });
  } catch (error) {
    console.error("Failed to list documents:", error);
    return res.status(500).json({ error: "Failed to retrieve documents" });
  }
});

router.get("/:documentId", async (req, res) => {
  try {
    const document = await getDocumentById(req.params.documentId, req.ownerId);
    if (!document) return res.status(404).json({ error: "Document not found" });
    return res.json({ document });
  } catch (error) {
    console.error("Failed to retrieve document:", error);
    return res.status(500).json({ error: "Failed to retrieve document" });
  }
});

router.delete("/:documentId", async (req, res) => {
  try {
    const { documentId } = req.params;
    const document = await getDocumentById(documentId, req.ownerId);
    if (!document) return res.status(404).json({ error: "Document not found" });
    await deleteChunksByDocumentId(documentId, req.ownerId);
    return res.json({ message: "Document deleted successfully", documentId });
  } catch (error) {
    console.error("Document deletion failed:", error);
    return res.status(500).json({ error: "Failed to delete document" });
  }
});

export default router;