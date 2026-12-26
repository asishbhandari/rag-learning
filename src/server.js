import app from "./app.js";
import { appConfig } from "./config/ai.config.js";
import { ensureReady, deleteExpiredChunks } from "./repositories/vector.repository.js";

const PORT = Number(process.env.PORT) || 3000; // Render injects PORT

async function cleanupExpired() {
  const before = new Date(Date.now() - appConfig.documentTtlHours * 3600_000);
  try {
    await deleteExpiredChunks(before);
    console.log(`TTL cleanup: removed chunks older than ${before.toISOString()}`);
  } catch (error) {
    console.error("TTL cleanup failed:", error.message);
  }
}

async function start() {
  await ensureReady();
  await cleanupExpired();
  setInterval(cleanupExpired, 60 * 60_000).unref();

  const server = app.listen(PORT, "0.0.0.0", () => console.log(`Server running on port ${PORT}`));

  for (const signal of ["SIGTERM", "SIGINT"]) {
    process.on(signal, () => {
      console.log(`${signal} received, shutting down`);
      server.close(() => process.exit(0));
      setTimeout(() => process.exit(1), 10_000).unref();
    });
  }
}

start().catch((error) => {
  console.error("Startup failed:", error);
  process.exit(1);
});