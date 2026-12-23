import { Router, Request, Response } from "express";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "../db/index.js";
import { opportunities } from "../db/schema.js";
import { requireAuth, requireRole } from "../middleware/auth.js";

const router = Router();

// ── GET /career (list opportunities) ──
router.get("/", requireAuth, async (req: Request, res: Response) => {
  const { type, field } = req.query;

  let results = await db.query.opportunities.findMany({
    orderBy: (t, { desc }) => [desc(t.createdAt)],
  });

  if (type && (type === "internship" || type === "job")) {
    results = results.filter((o) => o.type === type);
  }
  if (field && field !== "All fields") {
    results = results.filter((o) => o.field.toLowerCase() === (field as string).toLowerCase());
  }

  res.json({ ok: true, data: results });
});

// ── POST /career (alumnus posts an opportunity) ──
const opportunitySchema = z.object({
  title: z.string().min(1).max(256),
  company: z.string().min(1).max(128),
  city: z.string().min(1).max(64),
  field: z.string().min(1).max(64),
  type: z.enum(["internship", "job"]),
  description: z.string().min(10).max(2000),
  applyBy: z.string().datetime(),
  applyUrl: z.string().url().optional(),
});

router.post(
  "/",
  requireAuth,
  requireRole("alumnus"),
  async (req: Request, res: Response) => {
    const parsed = opportunitySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ ok: false, error: parsed.error.flatten() });
      return;
    }

    const [opp] = await db
      .insert(opportunities)
      .values({
        postedBy: req.auth!.userId,
        ...parsed.data,
        applyBy: new Date(parsed.data.applyBy),
      })
      .returning();

    res.status(201).json({ ok: true, data: opp });
  }
);

// ── DELETE /career/:id ──
router.delete(
  "/:id",
  requireAuth,
  requireRole("alumnus", "admin"),
  async (req: Request, res: Response) => {
    const id = String(req.params.id);

    // Alumnus can only delete their own
    if (req.auth!.role === "alumnus") {
      const opp = await db.query.opportunities.findFirst({
        where: eq(opportunities.id, id),
      });
      if (!opp || opp.postedBy !== req.auth!.userId) {
        res.status(403).json({ ok: false, error: "Not authorized" });
        return;
      }
    }

    await db.delete(opportunities).where(eq(opportunities.id, id));
    res.json({ ok: true, message: "Opportunity deleted" });
  }
);

export default router;
