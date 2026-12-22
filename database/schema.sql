-- ApexHack 2026 Relational PostgreSQL Schema
-- Matches src/db/schema.ts (Drizzle ORM / Cloud SQL for PostgreSQL)
-- Also compatible with standalone PostgreSQL or Supabase SQL Editor.

CREATE TABLE IF NOT EXISTS participants (
  id SERIAL PRIMARY KEY,
  full_name TEXT NOT NULL,
  date_of_birth TEXT NOT NULL, -- YYYY-MM-DD
  gender TEXT,
  email TEXT NOT NULL UNIQUE,
  mobile_number TEXT NOT NULL,
  whatsapp_number TEXT,
  college_name TEXT NOT NULL,
  department TEXT NOT NULL,
  current_year TEXT NOT NULL,
  degree_course TEXT NOT NULL,
  college_location TEXT NOT NULL,
  student_id_roll TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS teams (
  id SERIAL PRIMARY KEY,
  team_name TEXT NOT NULL,
  leader_participant_id INTEGER NOT NULL REFERENCES participants(id) ON DELETE CASCADE,
  leader_name TEXT NOT NULL,
  member_count INTEGER NOT NULL CHECK (member_count BETWEEN 2 AND 4),
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS team_members (
  id SERIAL PRIMARY KEY,
  team_id INTEGER NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  member_number INTEGER NOT NULL CHECK (member_number BETWEEN 1 AND 4),
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  department TEXT NOT NULL,
  college_name TEXT NOT NULL,
  is_leader BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS registration_records (
  id SERIAL PRIMARY KEY,
  registration_id TEXT NOT NULL UNIQUE,
  participant_id INTEGER NOT NULL UNIQUE REFERENCES participants(id) ON DELETE CASCADE,
  team_id INTEGER REFERENCES teams(id) ON DELETE SET NULL,
  participation_type TEXT NOT NULL CHECK (participation_type IN ('Individual', 'Team')),
  domain TEXT NOT NULL,
  other_domain TEXT,
  project_idea TEXT NOT NULL,
  previous_experience BOOLEAN NOT NULL DEFAULT FALSE,
  technical_skills TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Approved', 'Rejected')),
  admin_notes TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS admin_users (
  id SERIAL PRIMARY KEY,
  uid TEXT UNIQUE,
  email TEXT NOT NULL UNIQUE,
  display_name TEXT,
  role TEXT NOT NULL DEFAULT 'admin',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  last_login_at TIMESTAMP
);

-- Seed an initial authorized administrator email (replace with your organizer email):
-- INSERT INTO admin_users (email, display_name, role, is_active)
-- VALUES ('organizer@university.edu', 'Lead Organizer', 'super_admin', TRUE)
-- ON CONFLICT (email) DO NOTHING;
