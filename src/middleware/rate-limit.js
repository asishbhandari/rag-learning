import { rateLimit } from "express-rate-limit";

const make = (windowMs, limit, message) =>
  rateLimit({ windowMs, limit, standardHeaders: "draft-7", legacyHeaders: false, message: { error: message } });

export const globalLimiter = make(60_000, 60, "Too many requests, slow down.");
export const chatLimiter = make(60_000, 10, "Chat limit reached (10/min). Try again shortly.");
export const uploadLimiter = make(60 * 60_000, 10, "Upload limit reached (10/hour).");