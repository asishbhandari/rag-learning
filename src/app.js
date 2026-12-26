import "dotenv/config";
import express from "express";
import cors from "cors";

import { appConfig } from "./config/ai.config.js";
import { globalLimiter } from "./middleware/rate-limit.js";
import chatRoutes from "./routes/chat.routes.js";
import documentRoutes from "./routes/document.routes.js";

const app = express();
app.set("trust proxy", 1); // Render is behind a proxy; needed for per-IP rate limiting

app.use(cors({ origin: appConfig.corsOrigins, allowedHeaders: ["Content-Type", "X-Session-Id"] }));
app.use(express.json({ limit: "1mb" }));

app.get("/health", (req, res) => res.json({ status: "ok", uptime: process.uptime() }));
app.get("/", (req, res) => res.json({ message: "RAG Learning API is running" }));

app.use("/api", globalLimiter);
app.use("/api/documents", documentRoutes);
app.use("/api/chat", chatRoutes);

app.use((error, req, res, next) => {
  console.error("Unhandled API error:", error);
  if (res.headersSent) return next(error);
  const status = error.code === "LIMIT_FILE_SIZE" ? 413 : error.status || 400;
  res.status(status).json({ error: error.message || "Bad request" });
});

export default app;