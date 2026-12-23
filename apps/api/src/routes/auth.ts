import { Router, Request, Response } from "express";
import { eq, and, gt, isNull, or } from "drizzle-orm";
import { z } from "zod";
import { db } from "../db/index.js";
import { users, otpCodes, institutes } from "../db/schema.js";
import { signToken } from "../middleware/auth.js";
import { sendOtpEmail, generateOtp } from "../lib/email.js";
import { getEnv, isDemoMode } from "../lib/env.js";

const router = Router();

async function findInstituteByDomain(rawDomain: string) {
  const clean = rawDomain.trim().toLowerCase().replace(/^@/, "");
  return db.query.institutes.findFirst({
    where: or(
      eq(institutes.emailDomain, clean),
      eq(institutes.emailDomain, `@${clean}`)
    ),
  });
}

// ── POST /auth/otp/request ──
const otpRequestSchema = z.object({
  email: z.string().email(),
  role: z.enum(["student", "alumnus", "admin"]),
});

router.post("/otp/request", async (req: Request, res: Response) => {
  const parsed = otpRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ ok: false, error: "Invalid email or role" });
    return;
  }

  const { email, role } = parsed.data;
  const normalizedEmail = email.trim().toLowerCase();
  const domain = normalizedEmail.split("@")[1];

  const institute = await findInstituteByDomain(domain);
  if (!institute) {
    res
      .status(400)
      .json({ ok: false, error: "Email domain not registered to any institute" });
    return;
  }

  const code = generateOtp();
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

  await db
    .insert(otpCodes)
    .values({ email: normalizedEmail, code, role, expiresAt });

  const emailSent = await sendOtpEmail(normalizedEmail, code, institute.name);
  const demo = isDemoMode();

  res.json({
    ok: true,
    message: emailSent
      ? "OTP sent to your email"
      : demo
        ? "Demo mode: use the verification code shown below"
        : "OTP generated",
    ...(demo ? { data: { demoOtp: code } } : {}),
  });
});

// ── POST /auth/otp/verify ──
const otpVerifySchema = z.object({
  email: z.string().email(),
  code: z.string().length(6),
});

router.post("/otp/verify", async (req: Request, res: Response) => {
  const parsed = otpVerifySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ ok: false, error: "Invalid request" });
    return;
  }

  const normalizedEmail = parsed.data.email.trim().toLowerCase();
  const { code } = parsed.data;

  // Find valid OTP
  const otp = await db.query.otpCodes.findFirst({
    where: and(
      eq(otpCodes.email, normalizedEmail),
      eq(otpCodes.code, code),
      gt(otpCodes.expiresAt, new Date()),
      isNull(otpCodes.usedAt)
    ),
    orderBy: (t, { desc }) => [desc(t.createdAt)],
  });

  if (!otp) {
    res.status(401).json({ ok: false, error: "Invalid or expired code" });
    return;
  }

  // Mark OTP as used
  await db
    .update(otpCodes)
    .set({ usedAt: new Date() })
    .where(eq(otpCodes.id, otp.id));

  // Find or create user
  const domain = normalizedEmail.split("@")[1];
  const institute = await findInstituteByDomain(domain);

  if (!institute) {
    res.status(400).json({ ok: false, error: "Institute not found" });
    return;
  }

  let user = await db.query.users.findFirst({
    where: eq(users.email, normalizedEmail),
  });

  if (!user) {
    const [newUser] = await db
      .insert(users)
      .values({
        email: normalizedEmail,
        name: normalizedEmail.split("@")[0].replace(/[._]/g, " "),
        role: otp.role,
        instituteId: institute.id,
      })
      .returning();
    user = newUser;
  }

  const token = signToken({
    userId: user.id,
    email: user.email,
    role: user.role,
    instituteId: user.instituteId,
  });

  const isProd = getEnv().NODE_ENV === "production";

  // Set HTTP-only cookie (cross-site safe in production Workers deployment)
  res.cookie("token", token, {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? "none" : "lax",
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  });

  res.json({
    ok: true,
    data: {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        instituteId: user.instituteId,
        profileComplete: user.profileComplete,
      },
      token,
    },
  });
});

// ── POST /auth/logout ──
router.post("/logout", (_req: Request, res: Response) => {
  const isProd = getEnv().NODE_ENV === "production";
  res.clearCookie("token", {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? "none" : "lax",
  });
  res.json({ ok: true, message: "Logged out" });
});

export default router;
