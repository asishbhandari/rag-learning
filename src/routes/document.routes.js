
import express from "express";
import { documents } from "../data/documents.js";
import { ingestDocument } from "../services/document.service.js";
import { vectorRepository } from "../container.js";

const router = express.Router();

router.post("/ingest-samples", async (req, res) => {
  try {
    const results = [];

    for (const document of documents) {
      // Delete previously ingested version before re-ingesting
      await vectorRepository.deleteByDocumentId(document.id);

      const result = await ingestDocument(
        document,
        vectorRepository
      );

      results.push(result);
    }

    res.json({
      message: "Sample documents ingested successfully",
      results
    });
  } catch (error) {
    console.error("Ingestion error:", error);

    res.status(500).json({
      error: "Failed to ingest sample documents"
    });
  }
});

export default router;
