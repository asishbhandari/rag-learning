import express from "express";
import { chat } from "../services/chat.service.js";
import { documentExists } from "../repositories/vector.repository.js";
import { requireSession } from "../middleware/session.js";
import { chatLimiter } from "../middleware/rate-limit.js";

const router = express.Router();

router.post("/", requireSession, chatLimiter, async (req, res) => {
  try {
    const { question, documentId } = req.body;

    if (!question || typeof question !== "string" || !question.trim()) {
      return res.status(400).json({ error: "Question is required" });
    }
    if (question.length > 1000) return res.status(400).json({ error: "Question is too long (max 1000 characters)" });
    if (!documentId || typeof documentId !== "string") return res.status(400).json({ error: "documentId is required" });

    if (!(await documentExists(documentId, req.ownerId))) {
      return res.status(404).json({ error: "Document not found" });
    }

    const result = await chat(question.trim(), 3, { documentId, ownerId: req.ownerId }, { includeRetrievedChunks: true });
    return res.json({ documentId, question: question.trim(), ...result });
  } catch (error) {
    console.error("Chat request failed:", error);
    const busy = error.status === 429;
    return res.status(busy ? 503 : 500).json({
      error: busy ? "The AI provider is busy, please try again in a minute." : "Failed to generate an answer",
    });
  }
});

export default router;