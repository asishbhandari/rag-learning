
import "dotenv/config";
import express from "express";

import { documents } from "./data/documents.js";
import { ingestDocument } from "./services/document.service.js";
import { vectorRepository } from "./container.js";
import chatRoutes from "./routes/chat.routes.js";
import documentRoutes from "./routes/document.routes.js";

const app = express();

app.use(express.json());

app.get("/", (req, res) => {
  res.json({
    message: "RAG Learning API is running"
  });
});

app.use("/api/chat", chatRoutes);
app.use("/api/documents", documentRoutes);

async function startServer() {
  try {
    // Ingest sample docs before accepting requests
    for (const document of documents) {
      await ingestDocument(document, vectorRepository);
    }

    console.log(
      `Ingested ${documents.length} sample documents`
    );

    const port = process.env.PORT || 3000;

    app.listen(port, () => {
      console.log(`Server running on port ${port}`);
    });
  } catch (error) {
    console.error("Startup failed:", error);
    process.exit(1);
  }
}

startServer();
