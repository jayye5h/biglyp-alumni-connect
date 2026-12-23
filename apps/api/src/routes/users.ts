import { Router, Request, Response } from "express";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "../db/index.js";
import { users, studentProfiles, alumniProfiles, adminProfiles } from "../db/schema.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { requiresParentalConsent } from "../lib/safety.js";

const router = Router();

// ── GET /users/me ──
router.get("/me", requireAuth, async (req: Request, res: Response) => {
  const user = await db.query.users.findFirst({
    where: eq(users.id, req.auth!.userId),
  });

  if (!user) {
    res.status(404).json({ ok: false, error: "User not found" });
    return;
  }

  // Fetch role-specific profile
  let profile: Record<string, unknown> = {};
  if (user.role === "student") {
    const sp = await db.query.studentProfiles.findFirst({
      where: eq(studentProfiles.userId, user.id),
    });
    if (sp) profile = sp;
  } else if (user.role === "alumnus") {
    const ap = await db.query.alumniProfiles.findFirst({
      where: eq(alumniProfiles.userId, user.id),
    });
    if (ap) profile = ap;
  } else {
    const adp = await db.query.adminProfiles.findFirst({
      where: eq(adminProfiles.userId, user.id),
    });
    if (adp) profile = adp;
  }

  res.json({ ok: true, data: { ...user, profile } });
});

// ── PUT /users/me/student-profile ──
const studentProfileSchema = z.object({
  name: z.string().min(1).max(128),
  branch: z.string().min(1),
  year: z.string().min(1),
  goals: z.array(z.string()).max(10),
  linkedIn: z.string().url().optional(),
  dateOfBirth: z.string().datetime().optional(),
});

router.put(
  "/me/student-profile",
  requireAuth,
  requireRole("student"),
  async (req: Request, res: Response) => {
    const parsed = studentProfileSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ ok: false, error: parsed.error.flatten() });
      return;
    }

    const { name, dateOfBirth, ...profileData } = parsed.data;

    // Check under-18 consent
    if (dateOfBirth) {
      const dob = new Date(dateOfBirth);
      if (requiresParentalConsent(dob)) {
        res.status(200).json({
          ok: true,
          requiresParentalConsent: true,
          message: "Parental consent is required for users under 18",
        });
        return;
      }
    }

    // Update user name
    await db.update(users)
      .set({ name, profileComplete: true, updatedAt: new Date() })
      .where(eq(users.id, req.auth!.userId));

    // Upsert student profile
    await db
      .insert(studentProfiles)
      .values({ userId: req.auth!.userId, ...profileData, dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : undefined })
      .onConflictDoUpdate({
        target: studentProfiles.userId,
        set: { ...profileData, dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : undefined },
      });

    res.json({ ok: true, message: "Profile updated" });
  }
);

// ── PUT /users/me/alumni-profile ──
const alumniProfileSchema = z.object({
  name: z.string().min(1).max(128),
  batchYear: z.number().int().min(1950).max(2030),
  branch: z.string().min(1),
  currentRole: z.string().min(1),
  company: z.string().min(1),
  city: z.string().min(1),
  tags: z.array(z.string()).max(10),
  bio: z.string().max(1000).optional(),
  linkedIn: z.string().url().optional(),
});

router.put(
  "/me/alumni-profile",
  requireAuth,
  requireRole("alumnus"),
  async (req: Request, res: Response) => {
    const parsed = alumniProfileSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ ok: false, error: parsed.error.flatten() });
      return;
    }

    const { name, ...profileData } = parsed.data;

    await db.update(users)
      .set({ name, profileComplete: true, updatedAt: new Date() })
      .where(eq(users.id, req.auth!.userId));

    await db
      .insert(alumniProfiles)
      .values({ userId: req.auth!.userId, ...profileData })
      .onConflictDoUpdate({
        target: alumniProfiles.userId,
        set: profileData,
      });

    res.json({ ok: true, message: "Profile updated" });
  }
);

// ── GET /users/alumni (browse alumni — students only) ──
router.get(
  "/alumni",
  requireAuth,
  requireRole("student"),
  async (req: Request, res: Response) => {
    const { branch, city, field } = req.query;

    const alumni = await db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        batchYear: alumniProfiles.batchYear,
        branch: alumniProfiles.branch,
        currentRole: alumniProfiles.currentRole,
        company: alumniProfiles.company,
        city: alumniProfiles.city,
        tags: alumniProfiles.tags,
        bio: alumniProfiles.bio,
        verified: alumniProfiles.verified,
        alumniAssociation: alumniProfiles.alumniAssociation,
      })
      .from(users)
      .innerJoin(alumniProfiles, eq(users.id, alumniProfiles.userId))
      .where(eq(users.instituteId, req.auth!.instituteId));

    // Client-side filtering for simplicity (in production, use Drizzle where clauses)
    let filtered = alumni;
    if (branch && branch !== "Any branch") {
      filtered = filtered.filter((a) => a.branch === branch);
    }
    if (city && city !== "Any city") {
      filtered = filtered.filter((a) => a.city === city);
    }
    if (field && field !== "All fields") {
      const target = String(field).toLowerCase();
      filtered = filtered.filter((a) =>
        a.tags.some((t) => t.toLowerCase() === target)
      );
    }

    res.json({ ok: true, data: filtered });
  }
);

// ── Admin: verify an alumnus ──
router.patch(
  "/:id/verify",
  requireAuth,
  requireRole("admin"),
  async (req: Request, res: Response) => {
    const id = String(req.params.id);
    await db
      .update(alumniProfiles)
      .set({ verified: true })
      .where(eq(alumniProfiles.userId, id));
    res.json({ ok: true, message: "Alumnus verified" });
  }
);

export default router;
