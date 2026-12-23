import { Router, Request, Response } from "express";
import { eq } from "drizzle-orm";
import { z } from "zod";
import multer from "multer";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { db } from "../db/index.js";
import {
  institutes,
  users,
  alumniProfiles,
  meetups,
  chatMessages,
} from "../db/schema.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { getEnv } from "../lib/env.js";

// memoryStorage is required on Cloudflare Workers (no local writable disk)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024 }, // 2 MB
  fileFilter: (_req, file, cb) => {
    const allowed = ["image/png", "image/jpeg", "image/webp"];
    cb(null, allowed.includes(file.mimetype));
  },
});

async function storeUploadedFile(file: Express.Multer.File): Promise<string> {
  const ext = path.extname(file.originalname) || ".png";
  const key = `${randomUUID()}${ext.toLowerCase()}`;
  const bucket = getEnv().UPLOADS_BUCKET;

  if (bucket) {
    await bucket.put(key, file.buffer, {
      httpMetadata: { contentType: file.mimetype },
    });
  } else {
    // Local Node.js dev fallback when R2 is not bound
    const fs = await import("node:fs/promises");
    const uploadsDir = path.resolve("uploads");
    await fs.mkdir(uploadsDir, { recursive: true });
    await fs.writeFile(path.join(uploadsDir, key), file.buffer);
  }

  return `/uploads/${key}`;
}

const router = Router();

// ── GET /admin/institute (branding info) ──
router.get(
  "/institute",
  requireAuth,
  requireRole("admin"),
  async (req: Request, res: Response) => {
    const inst = await db.query.institutes.findFirst({
      where: eq(institutes.id, req.auth!.instituteId),
    });
    res.json({ ok: true, data: inst });
  }
);

// ── PUT /admin/institute (update branding) ──
const brandingSchema = z.object({
  name: z.string().min(1).max(256).optional(),
  shortName: z.string().min(1).max(64).optional(),
  abbreviation: z.string().min(1).max(16).optional(),
  accreditation: z.string().max(128).optional(),
  motto: z.string().max(256).optional(),
  primaryColor: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .optional(),
  emailDomain: z.string().min(1).max(128).optional(),
});

router.put(
  "/institute",
  requireAuth,
  requireRole("admin"),
  async (req: Request, res: Response) => {
    const parsed = brandingSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ ok: false, error: "Invalid branding details" });
      return;
    }

    const updateData = { ...parsed.data };
    if (updateData.emailDomain) {
      updateData.emailDomain = updateData.emailDomain.trim().toLowerCase().replace(/^@/, "");
    }

    const [updated] = await db
      .update(institutes)
      .set(updateData)
      .where(eq(institutes.id, req.auth!.instituteId))
      .returning();

    res.json({ ok: true, data: updated });
  }
);

// ── POST /admin/institute/logo ──
router.post(
  "/institute/logo",
  requireAuth,
  requireRole("admin"),
  upload.single("logo"),
  async (req: Request, res: Response) => {
    if (!req.file) {
      res.status(400).json({ ok: false, error: "No valid image uploaded (PNG, JPEG, or WebP, max 2 MB)" });
      return;
    }
    const logoUrl = await storeUploadedFile(req.file);
    await db
      .update(institutes)
      .set({ logoUrl })
      .where(eq(institutes.id, req.auth!.instituteId));

    res.json({ ok: true, data: { logoUrl } });
  }
);

// ── POST /admin/institute/building ──
router.post(
  "/institute/building",
  requireAuth,
  requireRole("admin"),
  upload.single("building"),
  async (req: Request, res: Response) => {
    if (!req.file) {
      res.status(400).json({ ok: false, error: "No valid image uploaded (PNG, JPEG, or WebP, max 2 MB)" });
      return;
    }
    const buildingPhotoUrl = await storeUploadedFile(req.file);
    await db
      .update(institutes)
      .set({ buildingPhotoUrl })
      .where(eq(institutes.id, req.auth!.instituteId));

    res.json({ ok: true, data: { buildingPhotoUrl } });
  }
);

// ── GET /admin/verification-queue ──
router.get(
  "/verification-queue",
  requireAuth,
  requireRole("admin"),
  async (req: Request, res: Response) => {
    const unverified = await db
      .select({
        userId: alumniProfiles.userId,
        name: users.name,
        email: users.email,
        branch: alumniProfiles.branch,
        company: alumniProfiles.company,
        currentRole: alumniProfiles.currentRole,
        batchYear: alumniProfiles.batchYear,
        city: alumniProfiles.city,
      })
      .from(alumniProfiles)
      .innerJoin(users, eq(users.id, alumniProfiles.userId))
      .where(eq(alumniProfiles.verified, false));

    res.json({ ok: true, data: unverified });
  }
);

// ── GET /admin/flagged-messages ──
router.get(
  "/flagged-messages",
  requireAuth,
  requireRole("admin"),
  async (_req: Request, res: Response) => {
    const flagged = await db.query.chatMessages.findMany({
      where: eq(chatMessages.flagged, true),
      orderBy: (t, { desc }) => [desc(t.createdAt)],
    });
    res.json({ ok: true, data: flagged });
  }
);

// ── POST /admin/meetups ──
const meetupSchema = z.object({
  title: z.string().min(1).max(256),
  description: z.string().max(2000).optional(),
  date: z.string().datetime(),
  time: z.string().min(1).max(16).default("18:00"),
  venue: z.string().min(1).max(512).default("Campus Auditorium"),
});

router.post(
  "/meetups",
  requireAuth,
  requireRole("admin"),
  async (req: Request, res: Response) => {
    const parsed = meetupSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ ok: false, error: "Invalid meetup details" });
      return;
    }

    const [meetup] = await db
      .insert(meetups)
      .values({
        organizedBy: req.auth!.userId,
        title: parsed.data.title,
        description: parsed.data.description,
        date: new Date(parsed.data.date),
        time: parsed.data.time,
        venue: parsed.data.venue,
        status: "approved",
      })
      .returning();

    res.status(201).json({ ok: true, data: meetup });
  }
);

// ── PATCH /admin/meetups/:id/status ──
router.patch(
  "/meetups/:id/status",
  requireAuth,
  requireRole("admin"),
  async (req: Request, res: Response) => {
    const id = String(req.params.id);
    const { status } = req.body;

    if (!["pending_approval", "approved", "rejected"].includes(status)) {
      res.status(400).json({ ok: false, error: "Invalid status" });
      return;
    }

    const [updated] = await db
      .update(meetups)
      .set({ status })
      .where(eq(meetups.id, id))
      .returning();

    res.json({ ok: true, data: updated });
  }
);

// ── GET /admin/stats ──
router.get(
  "/stats",
  requireAuth,
  requireRole("admin"),
  async (req: Request, res: Response) => {
    const allUsers = await db.query.users.findMany({
      where: eq(users.instituteId, req.auth!.instituteId),
    });

    const stats = {
      totalUsers: allUsers.length,
      students: allUsers.filter((u) => u.role === "student").length,
      alumni: allUsers.filter((u) => u.role === "alumnus").length,
      admins: allUsers.filter((u) => u.role === "admin").length,
    };

    res.json({ ok: true, data: stats });
  }
);

export default router;
