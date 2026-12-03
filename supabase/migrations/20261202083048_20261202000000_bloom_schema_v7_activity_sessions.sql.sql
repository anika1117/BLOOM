/*
# Bloom schema v7 — activity sessions + dietary egg preference

1. New Table: `activity_sessions`
   - One row per logged activity session (walking, strength, cycling, swimming, yoga, running, dance).
   - This is the source of truth for activity. Daily aggregates on `daily_logs`
     (steps, walking_minutes, strength_minutes, activity_minutes, calories_burned)
     are recomputed from these rows, which prevents double counting and keeps every
     screen (rings, cards, reports) consistent.
   - Columns:
     - `id` uuid primary key
     - `user_id` uuid, owner, defaults to auth.uid()
     - `log_date` date — the day the activity belongs to
     - `activity_type` text — walking | strength | cycling | swimming | yoga | running | dance
     - `subtype` text — e.g. weightlifting, zumba, freestyle, hatha
     - `duration_minutes` numeric — actual or estimated duration
     - `duration_source` text — 'entered' | 'estimated'
     - `steps` int — actual or estimated steps
     - `steps_source` text — 'entered' | 'estimated'
     - `intensity` text — light | moderate | vigorous (or slow/moderate/fast)
     - `pace` text — free-form pace label where applicable
     - `distance_km` numeric — optional user-entered or estimated distance
     - `distance_source` text — 'entered' | 'estimated'
     - `calories_estimated` numeric — MET-based estimate at log time
     - `calories_manual` numeric — user override, never overwritten
     - `calories_final` numeric — what summaries use (manual if present, else estimated)
     - `calc_source` text — 'estimated' | 'manual'
     - `calc_inputs` jsonb — audit record: weight used, MET value, method, entered vs derived flags
     - `created_at`, `updated_at`
2. Modified Table: `profiles`
   - `eats_eggs` boolean — egg preference collected at onboarding; null = not yet asked.
     Used with `diet` to control every food recommendation in the app.
3. Security
   - RLS enabled on `activity_sessions`.
   - Four owner-scoped CRUD policies TO authenticated using auth.uid() = user_id.
   - GRANT SELECT, INSERT, UPDATE, DELETE to authenticated only.
4. Notes
   - Fully additive; no existing rows or columns are touched.
   - `calc_inputs` preserves the body weight and MET reference used when the session
     was logged, so historical records are never silently recalculated.
*/

CREATE TABLE IF NOT EXISTS activity_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  log_date date NOT NULL DEFAULT CURRENT_DATE,
  activity_type text NOT NULL,
  subtype text,
  duration_minutes numeric NOT NULL DEFAULT 0,
  duration_source text DEFAULT 'entered',
  steps int DEFAULT 0,
  steps_source text DEFAULT 'entered',
  intensity text,
  pace text,
  distance_km numeric,
  distance_source text,
  calories_estimated numeric,
  calories_manual numeric,
  calories_final numeric NOT NULL DEFAULT 0,
  calc_source text NOT NULL DEFAULT 'estimated',
  calc_inputs jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE activity_sessions ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_activity_sessions_user_date ON activity_sessions (user_id, log_date DESC);

GRANT SELECT, INSERT, UPDATE, DELETE ON activity_sessions TO authenticated;

DROP POLICY IF EXISTS "select_own_activity_sessions" ON activity_sessions;
CREATE POLICY "select_own_activity_sessions" ON activity_sessions FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_activity_sessions" ON activity_sessions;
CREATE POLICY "insert_own_activity_sessions" ON activity_sessions FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_activity_sessions" ON activity_sessions;
CREATE POLICY "update_own_activity_sessions" ON activity_sessions FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_activity_sessions" ON activity_sessions;
CREATE POLICY "delete_own_activity_sessions" ON activity_sessions FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

ALTER TABLE profiles ADD COLUMN IF NOT EXISTS eats_eggs boolean;
