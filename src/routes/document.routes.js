import express from "express";
import multer from "multer";
import path from "node:path";
import { PDFParse } from "pdf-parse";

import { ingestDocument } from "../services/ingestion.service.js";
import {
  listDocuments,
  getDocumentById,
  deleteChunksByDocumentId,
} from "../repositories/vector.repository.js";

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10 MB
  },
  fileFilter: (req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();

    if (![".pdf", ".txt"].includes(extension)) {
      return callback(
        new Error("Only PDF and TXT files are supported")
      );
    }

    callback(null, true);
  },
});

async function extractTextFromFile(file) {
  const extension = path.extname(file.originalname).toLowerCase();

  if (extension === ".txt") {
    return file.buffer.toString("utf-8");
  }

  if (extension === ".pdf") {
    // Basic file-signature check.
    if (file.buffer.subarray(0, 5).toString() !== "%PDF-") {
      throw new Error("The uploaded file is not a valid PDF");
    }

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

// Upload and ingest a document.
router.post("/upload", upload.single("file"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        error: "Please upload a PDF or TXT file using the 'file' field",
      });
    }

    const text = await extractTextFromFile(req.file);

    if (!text.trim()) {
      return res.status(400).json({
        error:
          "No readable text found. Scanned PDFs without a text layer are not supported yet.",
      });
    }

    const title = path
      .basename(req.file.originalname, path.extname(req.file.originalname))
      .trim();

    const document = await ingestDocument({ title, text });

    return res.status(201).json({
      message: "Document uploaded and indexed successfully",
      document,
    });
  } catch (error) {
    console.error("Document upload failed:", error);

    return res.status(400).json({
      error: error.message || "Document upload failed",
    });
  }
});

// List all indexed documents.
router.get("/", async (req, res) => {
  try {
    const documents = await listDocuments();

    return res.json({
      total: documents.length,
      documents,
    });
  } catch (error) {
    console.error("Failed to list documents:", error);

    return res.status(500).json({
      error: "Failed to retrieve documents",
    });
  }
});

// Get one document's metadata.
router.get("/:documentId", async (req, res) => {
  try {
    const document = await getDocumentById(req.params.documentId);

    if (!document) {
      return res.status(404).json({
        error: "Document not found",
      });
    }

    return res.json({ document });
  } catch (error) {
    console.error("Failed to retrieve document:", error);

    return res.status(500).json({
      error: "Failed to retrieve document",
    });
  }
});

// Delete a document and all its indexed chunks.
router.delete("/:documentId", async (req, res) => {
  try {
    const { documentId } = req.params;

    const document = await getDocumentById(documentId);

    if (!document) {
      return res.status(404).json({
        error: "Document not found",
      });
    }

    await deleteChunksByDocumentId(documentId);

    return res.json({
      message: "Document deleted successfully",
      documentId,
    });
  } catch (error) {
    console.error("Document deletion failed:", error);

    return res.status(500).json({
      error: "Failed to delete document",
    });
  }
});

export default router;