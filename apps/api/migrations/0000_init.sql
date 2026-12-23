CREATE TABLE IF NOT EXISTS institutes (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  short_name TEXT NOT NULL,
  abbreviation TEXT NOT NULL,
  accreditation TEXT,
  motto TEXT,
  email_domain TEXT NOT NULL UNIQUE,
  primary_color TEXT NOT NULL DEFAULT '#2D3F6E',
  logo_url TEXT,
  building_photo_url TEXT,
  created_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
);

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY NOT NULL,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('student', 'alumnus', 'admin')),
  institute_id TEXT NOT NULL REFERENCES institutes(id),
  profile_complete INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000),
  updated_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
);
CREATE INDEX IF NOT EXISTS users_institute_idx ON users(institute_id);

CREATE TABLE IF NOT EXISTS student_profiles (
  user_id TEXT PRIMARY KEY NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  branch TEXT NOT NULL,
  year TEXT NOT NULL,
  goals TEXT NOT NULL DEFAULT '[]',
  linkedin TEXT,
  cgpa REAL,
  date_of_birth INTEGER,
  parent_consent_given INTEGER DEFAULT 0,
  parent_email TEXT
);

CREATE TABLE IF NOT EXISTS alumni_profiles (
  user_id TEXT PRIMARY KEY NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  batch_year INTEGER NOT NULL,
  branch TEXT NOT NULL,
  current_role TEXT NOT NULL,
  company TEXT NOT NULL,
  city TEXT NOT NULL,
  tags TEXT NOT NULL DEFAULT '[]',
  verified INTEGER NOT NULL DEFAULT 0,
  alumni_association INTEGER NOT NULL DEFAULT 0,
  bio TEXT,
  linkedin TEXT
);
CREATE INDEX IF NOT EXISTS alumni_verified_idx ON alumni_profiles(verified);

CREATE TABLE IF NOT EXISTS admin_profiles (
  user_id TEXT PRIMARY KEY NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  designation TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS otp_codes (
  id TEXT PRIMARY KEY NOT NULL,
  email TEXT NOT NULL,
  code TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('student', 'alumnus', 'admin')),
  expires_at INTEGER NOT NULL,
  used_at INTEGER,
  created_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
);
CREATE INDEX IF NOT EXISTS otp_email_idx ON otp_codes(email);

CREATE TABLE IF NOT EXISTS connection_requests (
  id TEXT PRIMARY KEY NOT NULL,
  student_id TEXT NOT NULL REFERENCES users(id),
  alumnus_id TEXT NOT NULL REFERENCES users(id),
  message TEXT NOT NULL,
  ai_drafted_message TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'declined', 'withdrawn', 'expired')),
  expires_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
);
CREATE INDEX IF NOT EXISTS conn_student_idx ON connection_requests(student_id);
CREATE INDEX IF NOT EXISTS conn_alumnus_idx ON connection_requests(alumnus_id);

CREATE TABLE IF NOT EXISTS chat_threads (
  id TEXT PRIMARY KEY NOT NULL,
  request_id TEXT NOT NULL UNIQUE REFERENCES connection_requests(id),
  student_id TEXT NOT NULL REFERENCES users(id),
  alumnus_id TEXT NOT NULL REFERENCES users(id),
  last_message_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
);

CREATE TABLE IF NOT EXISTS chat_messages (
  id TEXT PRIMARY KEY NOT NULL,
  thread_id TEXT NOT NULL REFERENCES chat_threads(id) ON DELETE CASCADE,
  sender_id TEXT NOT NULL REFERENCES users(id),
  content TEXT NOT NULL,
  flagged INTEGER NOT NULL DEFAULT 0,
  flag_reason TEXT,
  created_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
);
CREATE INDEX IF NOT EXISTS msg_thread_idx ON chat_messages(thread_id);

CREATE TABLE IF NOT EXISTS opportunities (
  id TEXT PRIMARY KEY NOT NULL,
  posted_by TEXT NOT NULL REFERENCES users(id),
  title TEXT NOT NULL,
  company TEXT NOT NULL,
  city TEXT NOT NULL,
  field TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('internship', 'job')),
  description TEXT NOT NULL,
  apply_by INTEGER NOT NULL,
  apply_url TEXT,
  created_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
);
CREATE INDEX IF NOT EXISTS opp_type_idx ON opportunities(type);

CREATE TABLE IF NOT EXISTS doubts (
  id TEXT PRIMARY KEY NOT NULL,
  author_id TEXT NOT NULL REFERENCES users(id),
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  category TEXT NOT NULL,
  answer_count INTEGER NOT NULL DEFAULT 0,
  flagged INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
);

CREATE TABLE IF NOT EXISTS doubt_answers (
  id TEXT PRIMARY KEY NOT NULL,
  doubt_id TEXT NOT NULL REFERENCES doubts(id) ON DELETE CASCADE,
  author_id TEXT NOT NULL REFERENCES users(id),
  body TEXT NOT NULL,
  created_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
);

CREATE TABLE IF NOT EXISTS meetups (
  id TEXT PRIMARY KEY NOT NULL,
  title TEXT NOT NULL,
  organized_by TEXT NOT NULL REFERENCES users(id),
  date INTEGER NOT NULL,
  time TEXT NOT NULL,
  venue TEXT NOT NULL,
  description TEXT,
  status TEXT NOT NULL DEFAULT 'pending_approval' CHECK (status IN ('pending_approval', 'approved', 'rejected')),
  created_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
);

CREATE TABLE IF NOT EXISTS contribute_items (
  id TEXT PRIMARY KEY NOT NULL,
  institute_id TEXT NOT NULL REFERENCES institutes(id),
  title TEXT NOT NULL,
  contact_person TEXT NOT NULL,
  category TEXT NOT NULL,
  description TEXT,
  visible INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
);
