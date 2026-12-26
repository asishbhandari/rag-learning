import express from "express";

import { chat } from "../services/chat.service.js";
import { getDocumentById } from "../repositories/vector.repository.js";

const router = express.Router();

router.post("/", async (req, res) => {
  try {
    const { question, documentId } = req.body;

    if (!question || typeof question !== "string" || !question.trim()) {
      return res.status(400).json({
        error: "Question is required",
      });
    }

    if (!documentId || typeof documentId !== "string") {
      return res.status(400).json({
        error: "documentId is required",
      });
    }

    const document = await getDocumentById(documentId);

    if (!document) {
      return res.status(404).json({
        error: "Document not found",
      });
    }

    const result = await chat(
      question.trim(),
      3,
      { documentId },
      { includeRetrievedChunks: true }
    );

    return res.json({
      documentId,
      question: question.trim(),
      ...result,
    });
  } catch (error) {
    console.error("Chat request failed:", error);

    return res.status(500).json({
      error: "Failed to generate an answer",
    });
  }
});

export default router;