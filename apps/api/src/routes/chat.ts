import { Router, Request, Response } from "express";
import { eq, and, or } from "drizzle-orm";
import { z } from "zod";
import { db } from "../db/index.js";
import { chatThreads, chatMessages } from "../db/schema.js";
import { requireAuth } from "../middleware/auth.js";
import { checkContent } from "../lib/safety.js";

const router = Router();

// ── GET /chats (my threads) ──
router.get("/", requireAuth, async (req: Request, res: Response) => {
  const threads = await db.query.chatThreads.findMany({
    where: or(
      eq(chatThreads.studentId, req.auth!.userId),
      eq(chatThreads.alumnusId, req.auth!.userId)
    ),
    orderBy: (t, { desc }) => [desc(t.lastMessageAt)],
  });

  res.json({ ok: true, data: threads });
});

// ── GET /chats/:threadId/messages ──
router.get("/:threadId/messages", requireAuth, async (req: Request, res: Response) => {
  const threadId = String(req.params.threadId);

  // Verify user belongs to this thread
  const thread = await db.query.chatThreads.findFirst({
    where: and(
      eq(chatThreads.id, threadId),
      or(
        eq(chatThreads.studentId, req.auth!.userId),
        eq(chatThreads.alumnusId, req.auth!.userId)
      )
    ),
  });

  if (!thread) {
    res.status(404).json({ ok: false, error: "Thread not found" });
    return;
  }

  const messages = await db.query.chatMessages.findMany({
    where: eq(chatMessages.threadId, threadId),
    orderBy: (t, { asc }) => [asc(t.createdAt)],
  });

  res.json({ ok: true, data: messages });
});

// ── POST /chats/:threadId/messages ──
const messageSchema = z.object({
  content: z.string().min(1).max(2000),
});

router.post("/:threadId/messages", requireAuth, async (req: Request, res: Response) => {
  const threadId = String(req.params.threadId);
  const parsed = messageSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ ok: false, error: "Invalid message" });
    return;
  }

  // Verify user belongs to this thread
  const thread = await db.query.chatThreads.findFirst({
    where: and(
      eq(chatThreads.id, threadId),
      or(
        eq(chatThreads.studentId, req.auth!.userId),
        eq(chatThreads.alumnusId, req.auth!.userId)
      )
    ),
  });

  if (!thread) {
    res.status(404).json({ ok: false, error: "Thread not found" });
    return;
  }

  // Safety check
  const flagReason = checkContent(parsed.data.content);

  const [message] = await db
    .insert(chatMessages)
    .values({
      threadId,
      senderId: req.auth!.userId,
      content: parsed.data.content,
      flagged: !!flagReason,
      flagReason,
    })
    .returning();

  // Update thread's last message timestamp
  await db
    .update(chatThreads)
    .set({ lastMessageAt: new Date() })
    .where(eq(chatThreads.id, threadId));

  res.status(201).json({ ok: true, data: message });
});

export default router;
