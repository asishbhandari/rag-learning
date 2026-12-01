
import express from "express";
import { chatWithDocuments } from "../services/chat.service.js";
import { vectorRepository } from "../container.js";

const router = express.Router();

router.post("/", async (req, res) => {
  try {
    const { question } = req.body;

    if (!question || typeof question !== "string" || !question.trim()) {
      return res.status(400).json({
        error: "A valid question is required"
      });
    }

    const result = await chatWithDocuments(
      question.trim(),
      vectorRepository
    );

    return res.json(result);
  } catch (error) {
    console.error("Chat error:", error);

    return res.status(500).json({
      error: "Failed to process question"
    });
  }
});

export default router;
