-- Idempotent seed data for Alumni Connect (Cloudflare D1 / SQLite)
-- Apply locally:  npm run db:seed:local
-- Apply remote:   npm run db:seed:remote

-- Institute
INSERT OR IGNORE INTO institutes (
  id, name, short_name, abbreviation, accreditation, motto, email_domain, primary_color
) VALUES (
  '11111111-1111-4111-8111-111111111111',
  'Indian Institute of Technology Delhi',
  'IIT Delhi',
  'IITD',
  'NAAC A++ | NIRF #2',
  'तमसो मा ज्योतिर्गमय',
  'iitd.ac.in',
  '#2D3F6E'
);

-- Admin user
INSERT OR IGNORE INTO users (id, email, name, role, institute_id, profile_complete) VALUES (
  '22222222-2222-4222-8222-222222222001',
  'admin@iitd.ac.in',
  'Dr. Meera Nair',
  'admin',
  '11111111-1111-4111-8111-111111111111',
  1
);

INSERT OR IGNORE INTO admin_profiles (user_id, designation) VALUES (
  '22222222-2222-4222-8222-222222222001',
  'Deputy Registrar, Alumni Relations'
);

-- Alumni users (Priya & Arjun verified; Neha pending verification queue)
INSERT OR IGNORE INTO users (id, email, name, role, institute_id, profile_complete) VALUES
  ('33333333-3333-4333-8333-333333333001', 'priya.sharma@iitd.ac.in', 'Priya Sharma', 'alumnus', '11111111-1111-4111-8111-111111111111', 1),
  ('33333333-3333-4333-8333-333333333002', 'arjun.mehta@iitd.ac.in', 'Arjun Mehta', 'alumnus', '11111111-1111-4111-8111-111111111111', 1),
  ('33333333-3333-4333-8333-333333333003', 'neha.gupta@iitd.ac.in', 'Neha Gupta', 'alumnus', '11111111-1111-4111-8111-111111111111', 1);

INSERT OR IGNORE INTO alumni_profiles (
  user_id, batch_year, branch, current_role, company, city, tags, verified, alumni_association, bio, linkedin
) VALUES
  (
    '33333333-3333-4333-8333-333333333001',
    2015,
    'Computer Science',
    'Senior SWE',
    'Google India',
    'Bengaluru',
    '["AI/ML","Backend","Mentorship"]',
    1,
    1,
    'Priya Sharma is an IIT Delhi alumnus working in AI/ML systems at Google India.',
    'https://linkedin.com/in/priya-sharma'
  ),
  (
    '33333333-3333-4333-8333-333333333002',
    2012,
    'Mechanical Engineering',
    'Associate Partner',
    'McKinsey & Company',
    'New Delhi',
    '["Consulting","Strategy"]',
    1,
    0,
    'Arjun Mehta advises industrial and tech leaders at McKinsey & Company.',
    'https://linkedin.com/in/arjun-mehta'
  ),
  (
    '33333333-3333-4333-8333-333333333003',
    2018,
    'Electrical Engineering',
    'Product Lead',
    'Razorpay',
    'Bengaluru',
    '["FinTech","Product"]',
    0,
    0,
    'Neha Gupta leads checkout and merchant growth products at Razorpay.',
    'https://linkedin.com/in/neha-gupta'
  );

-- Student users
INSERT OR IGNORE INTO users (id, email, name, role, institute_id, profile_complete) VALUES
  ('44444444-4444-4444-8444-444444444001', 'rahul.kumar@iitd.ac.in', 'Rahul Kumar', 'student', '11111111-1111-4111-8111-111111111111', 1),
  ('44444444-4444-4444-8444-444444444002', 'ananya.singh@iitd.ac.in', 'Ananya Singh', 'student', '11111111-1111-4111-8111-111111111111', 1);

INSERT OR IGNORE INTO student_profiles (user_id, branch, year, goals) VALUES
  ('44444444-4444-4444-8444-444444444001', 'Computer Science', '3rd Year', '["internships","AI/ML","career guidance"]'),
  ('44444444-4444-4444-8444-444444444002', 'Electrical Engineering', '2nd Year', '["product management","entrepreneurship"]');

-- Opportunities
INSERT OR IGNORE INTO opportunities (
  id, posted_by, title, company, city, field, type, description, apply_by, apply_url
) VALUES
  (
    '55555555-5555-4555-8555-555555555001',
    '33333333-3333-4333-8333-333333333001',
    'Software Engineering Intern — AI Platform',
    'Google India',
    'Bengaluru',
    'AI/ML',
    'internship',
    'Join our ML infrastructure team for a 12-week summer internship working on large-scale evaluation pipelines.',
    (unixepoch() + 30 * 86400) * 1000,
    'https://careers.google.com'
  ),
  (
    '55555555-5555-4555-8555-555555555002',
    '33333333-3333-4333-8333-333333333003',
    'Associate Product Manager',
    'Razorpay',
    'Bengaluru',
    'FinTech',
    'job',
    'Own key checkout conversion initiatives across mobile and web merchants. Ideal for graduating seniors.',
    (unixepoch() + 30 * 86400) * 1000,
    'https://razorpay.com/jobs'
  );

-- Connection requests (1 accepted + 1 pending)
INSERT OR IGNORE INTO connection_requests (
  id, student_id, alumnus_id, message, status, expires_at
) VALUES
  (
    '66666666-6666-4666-8666-666666666001',
    '44444444-4444-4444-8444-444444444001',
    '33333333-3333-4333-8333-333333333001',
    'Hi Priya, I would love to learn about ML systems work at Google India.',
    'accepted',
    (unixepoch() + 7 * 86400) * 1000
  ),
  (
    '66666666-6666-4666-8666-666666666002',
    '44444444-4444-4444-8444-444444444002',
    '33333333-3333-4333-8333-333333333001',
    'Hello! Could I ask a few questions about switching from EE to software engineering?',
    'pending',
    (unixepoch() + 7 * 86400) * 1000
  );

-- Chat thread & messages for accepted connection
INSERT OR IGNORE INTO chat_threads (id, request_id, student_id, alumnus_id) VALUES (
  '77777777-7777-4777-8777-777777777001',
  '66666666-6666-4666-8666-666666666001',
  '44444444-4444-4444-8444-444444444001',
  '33333333-3333-4333-8333-333333333001'
);

INSERT OR IGNORE INTO chat_messages (id, thread_id, sender_id, content) VALUES
  (
    '88888888-8888-4888-8888-888888888001',
    '77777777-7777-4777-8777-777777777001',
    '44444444-4444-4444-8444-444444444001',
    'Hi Priya! Thanks for accepting my request.'
  ),
  (
    '88888888-8888-4888-8888-888888888002',
    '77777777-7777-4777-8777-777777777001',
    '33333333-3333-4333-8333-333333333001',
    'Happy to help, Rahul! What projects are you working on this semester?'
  );
