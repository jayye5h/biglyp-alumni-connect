import {
  sqliteTable,
  text,
  integer,
  real,
  index,
} from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";

const nowMs = () => sql`(unixepoch() * 1000)`;
const uuid = () => crypto.randomUUID();

// ── Institutes ──

export const institutes = sqliteTable("institutes", {
  id: text("id").primaryKey().$defaultFn(uuid),
  name: text("name").notNull(),
  shortName: text("short_name").notNull(),
  abbreviation: text("abbreviation").notNull(),
  accreditation: text("accreditation"),
  motto: text("motto"),
  emailDomain: text("email_domain").notNull().unique(),
  primaryColor: text("primary_color").default("#2D3F6E").notNull(),
  logoUrl: text("logo_url"),
  buildingPhotoUrl: text("building_photo_url"),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).default(nowMs()).notNull(),
});

// ── Users ──

export const users = sqliteTable(
  "users",
  {
    id: text("id").primaryKey().$defaultFn(uuid),
    email: text("email").notNull().unique(),
    name: text("name").notNull(),
    role: text("role", { enum: ["student", "alumnus", "admin"] }).notNull(),
    instituteId: text("institute_id")
      .references(() => institutes.id)
      .notNull(),
    profileComplete: integer("profile_complete", { mode: "boolean" })
      .default(false)
      .notNull(),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).default(nowMs()).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" }).default(nowMs()).notNull(),
  },
  (t) => ({ usersInstituteIdx: index("users_institute_idx").on(t.instituteId) })
);

// ── Student Profiles ──

export const studentProfiles = sqliteTable("student_profiles", {
  userId: text("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  branch: text("branch").notNull(),
  year: text("year").notNull(),
  goals: text("goals", { mode: "json" }).$type<string[]>().default([]).notNull(),
  linkedIn: text("linkedin"),
  cgpa: real("cgpa"),
  dateOfBirth: integer("date_of_birth", { mode: "timestamp_ms" }),
  parentConsentGiven: integer("parent_consent_given", { mode: "boolean" }).default(false),
  parentEmail: text("parent_email"),
});

// ── Alumni Profiles ──

export const alumniProfiles = sqliteTable(
  "alumni_profiles",
  {
    userId: text("user_id")
      .primaryKey()
      .references(() => users.id, { onDelete: "cascade" }),
    batchYear: integer("batch_year").notNull(),
    branch: text("branch").notNull(),
    currentRole: text("current_role").notNull(),
    company: text("company").notNull(),
    city: text("city").notNull(),
    tags: text("tags", { mode: "json" }).$type<string[]>().default([]).notNull(),
    verified: integer("verified", { mode: "boolean" }).default(false).notNull(),
    alumniAssociation: integer("alumni_association", { mode: "boolean" })
      .default(false)
      .notNull(),
    bio: text("bio"),
    linkedIn: text("linkedin"),
  },
  (t) => ({ alumniVerifiedIdx: index("alumni_verified_idx").on(t.verified) })
);

// ── Admin Profiles ──

export const adminProfiles = sqliteTable("admin_profiles", {
  userId: text("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  designation: text("designation").notNull(),
});

// ── OTP Codes ──

export const otpCodes = sqliteTable(
  "otp_codes",
  {
    id: text("id").primaryKey().$defaultFn(uuid),
    email: text("email").notNull(),
    code: text("code").notNull(),
    role: text("role", { enum: ["student", "alumnus", "admin"] }).notNull(),
    expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
    usedAt: integer("used_at", { mode: "timestamp_ms" }),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).default(nowMs()).notNull(),
  },
  (t) => ({ otpEmailIdx: index("otp_email_idx").on(t.email) })
);

// ── Connection Requests ──

export const connectionRequests = sqliteTable(
  "connection_requests",
  {
    id: text("id").primaryKey().$defaultFn(uuid),
    studentId: text("student_id")
      .references(() => users.id)
      .notNull(),
    alumnusId: text("alumnus_id")
      .references(() => users.id)
      .notNull(),
    message: text("message").notNull(),
    aiDraftedMessage: text("ai_drafted_message"),
    status: text("status", {
      enum: ["pending", "accepted", "declined", "withdrawn", "expired"],
    })
      .default("pending")
      .notNull(),
    expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).default(nowMs()).notNull(),
  },
  (t) => ({
    connStudentIdx: index("conn_student_idx").on(t.studentId),
    connAlumnusIdx: index("conn_alumnus_idx").on(t.alumnusId),
  })
);

// ── Chat Threads ──

export const chatThreads = sqliteTable("chat_threads", {
  id: text("id").primaryKey().$defaultFn(uuid),
  requestId: text("request_id")
    .references(() => connectionRequests.id)
    .notNull()
    .unique(),
  studentId: text("student_id")
    .references(() => users.id)
    .notNull(),
  alumnusId: text("alumnus_id")
    .references(() => users.id)
    .notNull(),
  lastMessageAt: integer("last_message_at", { mode: "timestamp_ms" }).default(nowMs()).notNull(),
});

// ── Chat Messages ──

export const chatMessages = sqliteTable(
  "chat_messages",
  {
    id: text("id").primaryKey().$defaultFn(uuid),
    threadId: text("thread_id")
      .references(() => chatThreads.id, { onDelete: "cascade" })
      .notNull(),
    senderId: text("sender_id")
      .references(() => users.id)
      .notNull(),
    content: text("content").notNull(),
    flagged: integer("flagged", { mode: "boolean" }).default(false).notNull(),
    flagReason: text("flag_reason"),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).default(nowMs()).notNull(),
  },
  (t) => ({ msgThreadIdx: index("msg_thread_idx").on(t.threadId) })
);

// ── Opportunities ──

export const opportunities = sqliteTable(
  "opportunities",
  {
    id: text("id").primaryKey().$defaultFn(uuid),
    postedBy: text("posted_by")
      .references(() => users.id)
      .notNull(),
    title: text("title").notNull(),
    company: text("company").notNull(),
    city: text("city").notNull(),
    field: text("field").notNull(),
    type: text("type", { enum: ["internship", "job"] }).notNull(),
    description: text("description").notNull(),
    applyBy: integer("apply_by", { mode: "timestamp_ms" }).notNull(),
    applyUrl: text("apply_url"),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).default(nowMs()).notNull(),
  },
  (t) => ({ oppTypeIdx: index("opp_type_idx").on(t.type) })
);

// ── Doubts ──

export const doubts = sqliteTable("doubts", {
  id: text("id").primaryKey().$defaultFn(uuid),
  authorId: text("author_id")
    .references(() => users.id)
    .notNull(),
  title: text("title").notNull(),
  body: text("body").notNull(),
  category: text("category").notNull(),
  answerCount: integer("answer_count").default(0).notNull(),
  flagged: integer("flagged", { mode: "boolean" }).default(false).notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).default(nowMs()).notNull(),
});

// ── Doubt Answers ──

export const doubtAnswers = sqliteTable("doubt_answers", {
  id: text("id").primaryKey().$defaultFn(uuid),
  doubtId: text("doubt_id")
    .references(() => doubts.id, { onDelete: "cascade" })
    .notNull(),
  authorId: text("author_id")
    .references(() => users.id)
    .notNull(),
  body: text("body").notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).default(nowMs()).notNull(),
});

// ── Meetups ──

export const meetups = sqliteTable("meetups", {
  id: text("id").primaryKey().$defaultFn(uuid),
  title: text("title").notNull(),
  organizedBy: text("organized_by")
    .references(() => users.id)
    .notNull(),
  date: integer("date", { mode: "timestamp_ms" }).notNull(),
  time: text("time").notNull(),
  venue: text("venue").notNull(),
  description: text("description"),
  status: text("status", {
    enum: ["pending_approval", "approved", "rejected"],
  })
    .default("pending_approval")
    .notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).default(nowMs()).notNull(),
});

// ── Contribute Items ──

export const contributeItems = sqliteTable("contribute_items", {
  id: text("id").primaryKey().$defaultFn(uuid),
  instituteId: text("institute_id")
    .references(() => institutes.id)
    .notNull(),
  title: text("title").notNull(),
  contactPerson: text("contact_person").notNull(),
  category: text("category").notNull(),
  description: text("description"),
  visible: integer("visible", { mode: "boolean" }).default(true).notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).default(nowMs()).notNull(),
});
