const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function requireSession(req, res, next) {
  const sessionId = req.get("x-session-id");
  if (!sessionId || !UUID_RE.test(sessionId)) {
    return res.status(400).json({ error: "Missing or invalid X-Session-Id header" });
  }
  req.ownerId = sessionId.toLowerCase();
  next();
}