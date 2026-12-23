import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import path from "node:path";

import { db, dbMiddleware } from "./db/index.js";
import { getEnv } from "./lib/env.js";
import authRoutes from "./routes/auth.js";
import userRoutes from "./routes/users.js";
import connectRoutes from "./routes/connect.js";
import chatRoutes from "./routes/chat.js";
import careerRoutes from "./routes/career.js";
import adminRoutes from "./routes/admin.js";

const app = express();

// Required behind Cloudflare / reverse proxies
app.set("trust proxy", 1);

// ── Security & CORS ──
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  })
);
app.use(
  cors({
    origin(origin, callback) {
      // Allow server-to-server / curl / same-origin requests without Origin header
      if (!origin) {
        callback(null, true);
        return;
      }
      const allowed = (getEnv().WEB_URL || "http://localhost:3000")
        .split(",")
        .map((u) => u.trim().replace(/\/+$/, ""))
        .filter(Boolean);

      if (allowed.includes(origin) || allowed.includes("*")) {
        callback(null, true);
        return;
      }
      callback(null, false);
    },
    credentials: true,
  })
);
app.use(express.json());
app.use(cookieParser());

// ── Health check (no DB needed) ──
app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    runtime: getEnv().DB ? "cloudflare-d1" : "unconfigured",
    uploads: getEnv().UPLOADS_BUCKET ? "r2" : "local-disk",
    timestamp: new Date().toISOString(),
  });
});

// ── Serve uploaded branding images (R2 on Workers, local disk fallback in Node) ──
app.get("/uploads/:key", async (req, res) => {
  const key = path.basename(String(req.params.key));
  const bucket = getEnv().UPLOADS_BUCKET;

  if (bucket) {
    const object = await bucket.get(key);
    if (!object) {
      res.status(404).json({ ok: false, error: "File not found" });
      return;
    }
    const contentType = object.httpMetadata?.contentType || "application/octet-stream";
    const buf = Buffer.from(await object.arrayBuffer());
    res.setHeader("Content-Type", contentType);
    res.setHeader("Cache-Control", "public, max-age=86400");
    res.send(buf);
    return;
  }

  // Local Node.js dev fallback
  try {
    const fs = await import("node:fs/promises");
    const filePath = path.resolve("uploads", key);
    const data = await fs.readFile(filePath);
    const ext = path.extname(key).toLowerCase();
    const mimeMap: Record<string, string> = {
      ".png": "image/png",
      ".jpg": "image/jpeg",
      ".jpeg": "image/jpeg",
      ".webp": "image/webp",
    };
    res.setHeader("Content-Type", mimeMap[ext] || "application/octet-stream");
    res.send(data);
  } catch {
    res.status(404).json({ ok: false, error: "File not found" });
  }
});

// ── Per-request DB scope for all API routes ──
app.use("/api", dbMiddleware);

// ── Public institute branding for sign-in / headers ──
app.get("/api/institute", async (_req, res) => {
  const inst = await db.query.institutes.findFirst();
  if (!inst) {
    res.status(404).json({ ok: false, error: "Institute not configured" });
    return;
  }
  res.json({ ok: true, data: inst });
});

// ── API Routes ──
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/connect", connectRoutes);
app.use("/api/chats", chatRoutes);
app.use("/api/career", careerRoutes);
app.use("/api/admin", adminRoutes);

// ── Error handler ──
app.use(
  (
    err: Error,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction
  ) => {
    console.error("Unhandled error:", err);
    res.status(500).json({ ok: false, error: "Internal server error" });
  }
);

export default app;
