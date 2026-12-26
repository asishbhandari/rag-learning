import "dotenv/config";
import express from "express";
import cors from "cors";

import chatRoutes from "./routes/chat.routes.js";
import documentRoutes from "./routes/document.routes.js";

const app = express();

app.use(cors({origin: "http://localhost:5173"}))
app.use(express.json({ limit: "1mb" }));
app.get("/", (req, res) => {
  res.json({
    message: "RAG Learning API is running",
  });
});

app.use("/api/documents", documentRoutes);
app.use("/api/chat", chatRoutes);

// Handle unexpected errors from middleware and routes.
app.use((error, req, res, next) => {
  console.error("Unhandled API error:", error);

  if (res.headersSent) {
    return next(error);
  }

  res.status(400).json({
    error: error.message || "Bad request",
  });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

export default app;