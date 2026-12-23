# Alumni Connect — Monorepo

A full-stack platform connecting students with verified alumni for mentorship, career guidance, and community building. Built for educational institutes starting with IIT Delhi.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | Next.js 15 (App Router), React 19, TypeScript, Material UI 6 |
| **Backend** | Express 5, Node.js, TypeScript |
| **Database** | PostgreSQL + Drizzle ORM |
| **Auth** | Email OTP → JWT (HTTP-only cookie) |
| **Email** | Resend API |
| **Monorepo** | npm workspaces |

## Project Structure

```
alumni-connect-codebase/
├── apps/
│   ├── api/                    # Express backend
│   │   └── src/
│   │       ├── db/             # Drizzle schema, migrations, seed
│   │       ├── middleware/     # JWT auth, role guards
│   │       ├── lib/            # Email (Resend), content safety
│   │       ├── routes/         # auth, users, connect, chat, career, admin
│   │       └── index.ts        # Server entry
│   └── web/                    # Next.js frontend
│       └── src/
│           ├── app/            # App Router pages
│           │   ├── page.tsx    # Sign-in (OTP)
│           │   └── (app)/      # Authenticated shell
│           │       ├── home/           # Student home
│           │       ├── connect/        # Browse & connect with alumni
│           │       ├── career/         # Opportunities board
│           │       ├── chats/          # Messaging
│           │       ├── dashboard/      # Alumni dashboard
│           │       └── admin/          # Admin dashboard + branding
│           ├── components/     # Shell, BrandHeader, Auth
│           ├── lib/            # API client, types, nav config
│           └── theme/          # MUI theme (Vyra-inspired palette)
└── packages/
    └── shared/                 # TypeScript interfaces shared across apps
```

## User Roles

| Role | Capabilities |
|------|-------------|
| **Student** | Browse alumni, send connection requests (max 3 open), chat, view career opportunities |
| **Alumnus** | Accept/decline requests, chat with students, post internships/jobs, optional Alumni Association badge |
| **Admin** | Institute branding (logo, building photo, colors), alumni verification queue, flagged content review, meetup management, platform statistics |

## Getting Started

### Prerequisites
- Node.js 20+
- PostgreSQL 15+
- A [Resend](https://resend.com) API key (for OTP emails)

### Setup

```bash
# 1. Clone and install
git clone <repo-url> && cd alumni-connect-codebase
npm install

# 2. Configure environment
cp .env.example .env
# Edit .env with your DATABASE_URL, JWT_SECRET, RESEND_API_KEY

# 3. Push schema to database
npm run db:push

# 4. Seed sample data (IIT Delhi + demo users)
npm run db:seed

# 5. Start dev servers (API on :4000, Web on :3000)
npm run dev
```

### Available Scripts

| Script | Description |
|--------|-------------|
| `npm run dev` | Start API + Web concurrently |
| `npm run build` | Build both apps |
| `npm run db:push` | Push Drizzle schema to PostgreSQL |
| `npm run db:generate` | Generate migration files |
| `npm run db:seed` | Seed database with demo data |
| `npm run db:studio` | Open Drizzle Studio GUI |

## Key Features

- **Email OTP Authentication** — institute email domain validation, 6-digit codes via Resend
- **Institute Branding** — configurable logo, campus photo, name, accreditation, motto, primary color
- **Connection Requests** — student → alumnus with message, 7-day expiry, rate limited to 3 open
- **Real-time Chat** — threaded messaging with 5-second polling
- **Content Safety** — regex-based flagging for self-harm, ragging, harassment keywords
- **Under-18 Consent** — parental consent flow for minors
- **Career Board** — alumni post internships/jobs, students browse and filter
- **Admin Panel** — verification queue, flagged content, meetup management, platform stats

## API Endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/api/auth/otp/request` | — | Request OTP |
| POST | `/api/auth/otp/verify` | — | Verify OTP, get JWT |
| POST | `/api/auth/logout` | ✓ | Clear session |
| GET | `/api/users/me` | ✓ | Current user + profile |
| PUT | `/api/users/me/student-profile` | Student | Update student profile |
| PUT | `/api/users/me/alumni-profile` | Alumnus | Update alumni profile |
| GET | `/api/users/alumni` | Student | Browse alumni |
| POST | `/api/connect/request` | Student | Send connection request |
| GET | `/api/connect/requests` | ✓ | My requests |
| PATCH | `/api/connect/requests/:id/accept` | Alumnus | Accept request |
| GET | `/api/chats` | ✓ | My chat threads |
| GET | `/api/chats/:id/messages` | ✓ | Thread messages |
| POST | `/api/chats/:id/messages` | ✓ | Send message |
| GET | `/api/career` | ✓ | List opportunities |
| POST | `/api/career` | Alumnus | Post opportunity |
| GET | `/api/admin/institute` | Admin | Get branding |
| PUT | `/api/admin/institute` | Admin | Update branding |
| POST | `/api/admin/institute/logo` | Admin | Upload logo |
| POST | `/api/admin/institute/building` | Admin | Upload building photo |
| GET | `/api/admin/stats` | Admin | Platform statistics |
| GET | `/api/admin/verification-queue` | Admin | Unverified alumni |
| GET | `/api/admin/flagged-messages` | Admin | Flagged content |

## Design System

Vyra-inspired palette adapted for academic use:

- **Background**: `#E4EAF4` (soft periwinkle)
- **Primary**: `#2D3F6E` (dark navy)
- **Primary Dark**: `#1A2744`
- **Secondary**: `#6C83B5` (soft blue)
- **Cards**: `#FFFFFF` with `border-radius: 16px`
- **Font**: Inter

## License

Proprietary — Biglyp / 360EDFIN Technologies Private Limited
