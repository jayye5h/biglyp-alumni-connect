import { Router, Request, Response } from "express";
import { eq, and, or } from "drizzle-orm";
import { z } from "zod";
import { db } from "../db/index.js";
import { connectionRequests, chatThreads } from "../db/schema.js";
import { requireAuth, requireRole } from "../middleware/auth.js";

const router = Router();

// ── POST /connect/request (student → alumnus) ──
const requestSchema = z.object({
  alumnusId: z.string().uuid(),
  message: z.string().min(10).max(1000),
});

router.post(
  "/request",
  requireAuth,
  requireRole("student"),
  async (req: Request, res: Response) => {
    const parsed = requestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ ok: false, error: parsed.error.flatten() });
      return;
    }

    // Check for existing pending request
    const existing = await db.query.connectionRequests.findFirst({
      where: and(
        eq(connectionRequests.studentId, req.auth!.userId),
        eq(connectionRequests.alumnusId, parsed.data.alumnusId),
        eq(connectionRequests.status, "pending")
      ),
    });

    if (existing) {
      res.status(409).json({ ok: false, error: "You already have a pending request to this alumnus" });
      return;
    }

    // Rate limit: max 3 open requests at a time
    const openRequests = await db.query.connectionRequests.findMany({
      where: and(
        eq(connectionRequests.studentId, req.auth!.userId),
        eq(connectionRequests.status, "pending")
      ),
    });

    if (openRequests.length >= 3) {
      res.status(429).json({ ok: false, error: "Maximum 3 open requests at a time" });
      return;
    }

    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

    const [request] = await db
      .insert(connectionRequests)
      .values({
        studentId: req.auth!.userId,
        alumnusId: parsed.data.alumnusId,
        message: parsed.data.message,
        expiresAt,
      })
      .returning();

    res.status(201).json({ ok: true, data: request });
  }
);

// ── GET /connect/requests (my requests) ──
router.get("/requests", requireAuth, async (req: Request, res: Response) => {
  const isStudent = req.auth!.role === "student";
  const field = isStudent ? connectionRequests.studentId : connectionRequests.alumnusId;

  const requests = await db.query.connectionRequests.findMany({
    where: eq(field, req.auth!.userId),
    orderBy: (t, { desc }) => [desc(t.createdAt)],
  });

  res.json({ ok: true, data: requests });
});

// ── PATCH /connect/requests/:id/accept (alumnus accepts) ──
router.patch(
  "/requests/:id/accept",
  requireAuth,
  requireRole("alumnus"),
  async (req: Request, res: Response) => {
    const id = String(req.params.id);

    const request = await db.query.connectionRequests.findFirst({
      where: and(
        eq(connectionRequests.id, id),
        eq(connectionRequests.alumnusId, req.auth!.userId),
        eq(connectionRequests.status, "pending")
      ),
    });

    if (!request) {
      res.status(404).json({ ok: false, error: "Request not found" });
      return;
    }

    await db
      .update(connectionRequests)
      .set({ status: "accepted" })
      .where(eq(connectionRequests.id, id));

    // Create chat thread
    const [thread] = await db
      .insert(chatThreads)
      .values({
        requestId: id,
        studentId: request.studentId,
        alumnusId: request.alumnusId,
      })
      .returning();

    res.json({ ok: true, data: { request: { ...request, status: "accepted" }, thread } });
  }
);

// ── PATCH /connect/requests/:id/decline ──
router.patch(
  "/requests/:id/decline",
  requireAuth,
  requireRole("alumnus"),
  async (req: Request, res: Response) => {
    const id = String(req.params.id);
    await db
      .update(connectionRequests)
      .set({ status: "declined" })
      .where(
        and(
          eq(connectionRequests.id, id),
          eq(connectionRequests.alumnusId, req.auth!.userId)
        )
      );
    res.json({ ok: true, message: "Request declined" });
  }
);

// ── PATCH /connect/requests/:id/withdraw (student withdraws) ──
router.patch(
  "/requests/:id/withdraw",
  requireAuth,
  requireRole("student"),
  async (req: Request, res: Response) => {
    const id = String(req.params.id);
    await db
      .update(connectionRequests)
      .set({ status: "withdrawn" })
      .where(
        and(
          eq(connectionRequests.id, id),
          eq(connectionRequests.studentId, req.auth!.userId)
        )
      );
    res.json({ ok: true, message: "Request withdrawn" });
  }
);

export default router;
