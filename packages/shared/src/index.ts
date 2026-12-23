// ── Roles ──
export type Role = "student" | "alumnus" | "admin";

// ── User ──
export interface User {
  id: string;
  email: string;
  role: Role;
  name: string;
  instituteId: string;
  profileComplete: boolean;
  createdAt: string;
}

export interface StudentProfile extends User {
  role: "student";
  branch: string;
  year: string;
  goals: string[];
  linkedIn?: string;
  cgpa?: number; // never exposed to alumni
  parentConsent?: boolean; // required if under 18
}

export interface AlumnusProfile extends User {
  role: "alumnus";
  batchYear: number;
  branch: string;
  currentRole: string;
  company: string;
  city: string;
  tags: string[];
  verified: boolean;
  alumniAssociation: boolean;
  bio?: string;
  linkedIn?: string;
}

export interface AdminProfile extends User {
  role: "admin";
  designation: string;
}

// ── Institute Branding ──
export interface InstituteBranding {
  id: string;
  name: string;
  shortName: string;
  abbreviation: string;
  accreditation: string;
  motto: string;
  emailDomain: string;
  primaryColor?: string;
  logoUrl: string;
  buildingPhotoUrl: string;
}

// ── Connection Request ──
export type RequestStatus = "pending" | "accepted" | "declined" | "withdrawn" | "expired";

export interface ConnectionRequest {
  id: string;
  studentId: string;
  alumnusId: string;
  message: string;
  status: RequestStatus;
  createdAt: string;
  expiresAt: string;
}

// ── Chat ──
export interface ChatThread {
  id: string;
  requestId: string;
  studentId: string;
  alumnusId: string;
  lastMessageAt: string;
  unreadCount: number;
}

export interface ChatMessage {
  id: string;
  threadId: string;
  senderId: string;
  content: string;
  flagged: boolean;
  createdAt: string;
}

// ── Career ──
export type OpportunityType = "internship" | "job";

export interface Opportunity {
  id: string;
  postedBy: string; // alumnus ID
  title: string;
  company: string;
  city: string;
  field: string;
  type: OpportunityType;
  description: string;
  applyBy: string;
  applyUrl?: string;
  createdAt: string;
}

// ── Doubt ──
export interface Doubt {
  id: string;
  authorId: string;
  title: string;
  body: string;
  category: string;
  answerCount: number;
  flagged: boolean;
  createdAt: string;
}

// ── Meetup ──
export type MeetupStatus = "pending_approval" | "approved" | "rejected";

export interface Meetup {
  id: string;
  title: string;
  organizedBy: string;
  date: string;
  time: string;
  venue: string;
  status: MeetupStatus;
  createdAt: string;
}

// ── API Response ──
export interface ApiResponse<T = unknown> {
  ok: boolean;
  data?: T;
  error?: string;
  message?: string;
}

// ── Auth ──
export interface OtpRequest {
  email: string;
  role: Role;
}

export interface OtpVerify {
  email: string;
  code: string;
}

export interface AuthSession {
  user: User;
  token: string;
}
