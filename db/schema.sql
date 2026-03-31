CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE reports (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  status      TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'done', 'failed')),
  career_stage TEXT NOT NULL CHECK (career_stage IN ('junior', 'mid', 'senior')),
  company_name TEXT NOT NULL,
  result      JSONB,
  error_msg   TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_reports_created_at ON reports (created_at);
