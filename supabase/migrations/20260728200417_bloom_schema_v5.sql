/*
# Bloom schema v5 — weight history + wellness sessions

## New Tables
- `weight_history` — tracks user weight over time for trend graphs
  - id, user_id, weight_kg, log_date, created_at
- `wellness_sessions` — logs completed breathing/meditation/stretching sessions
  - id, user_id, type, name, duration_minutes, completed_at

## Security
- Both tables have RLS enabled with owner-scoped CRUD for authenticated users
- user_id defaults to auth.uid() on insert
*/

CREATE TABLE IF NOT EXISTS weight_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES profiles(id) ON DELETE CASCADE,
  weight_kg numeric(5,2) NOT NULL,
  log_date date NOT NULL DEFAULT CURRENT_DATE,
  created_at timestamptz DEFAULT now(),
  UNIQUE(user_id, log_date)
);

ALTER TABLE weight_history ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_weights" ON weight_history;
CREATE POLICY "select_own_weights" ON weight_history FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_weights" ON weight_history;
CREATE POLICY "insert_own_weights" ON weight_history FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_weights" ON weight_history;
CREATE POLICY "update_own_weights" ON weight_history FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_weights" ON weight_history;
CREATE POLICY "delete_own_weights" ON weight_history FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_weight_history_user ON weight_history(user_id, log_date DESC);

CREATE TABLE IF NOT EXISTS wellness_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES profiles(id) ON DELETE CASCADE,
  type text NOT NULL,
  name text NOT NULL,
  duration_minutes integer NOT NULL DEFAULT 1,
  completed_at timestamptz DEFAULT now()
);

ALTER TABLE wellness_sessions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_wellness" ON wellness_sessions;
CREATE POLICY "select_own_wellness" ON wellness_sessions FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_wellness" ON wellness_sessions;
CREATE POLICY "insert_own_wellness" ON wellness_sessions FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_wellness" ON wellness_sessions;
CREATE POLICY "delete_own_wellness" ON wellness_sessions FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_wellness_sessions_user ON wellness_sessions(user_id, completed_at DESC);
