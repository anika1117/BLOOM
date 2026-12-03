/*
# Bloom — initial schema (multi-user, owner-scoped)

Bloom is a PCOS wellness companion. Each authenticated user owns a private set
of rows across all tables. Every table is locked with RLS and scoped to the
signed-in user via auth.uid().

## Tables created
1. profiles — extends auth.users with onboarding data (personal, PCOS, lifestyle, goals, prefs). One row per user.
2. daily_logs — one row per user per day holding hydration, nutrition, activity, sleep, mood, stress, and a computed health_score.
3. symptom_logs — one row per user per day holding a jsonb map of symptom -> severity plus notes.
4. period_cycles — period tracking entries (start, end, flow, symptoms).
5. medications — a user's recurring medications and their schedule.
6. medication_checks — daily taken/not-taken check-offs per medication.
7. challenge_progress — daily challenge completion records.
8. achievements — unlocked achievements (one row per user per achievement).
9. coach_messages — persisted AI wellness coach conversation turns.

## Security
- RLS enabled on every table.
- Four CRUD policies per table (select/insert/update/delete), scoped TO authenticated, using auth.uid() = user_id.
- Owner columns default to auth.uid() so client inserts that omit user_id still satisfy WITH CHECK.

## Notes
- profiles.id is the user's auth uid (1:1 with auth.users).
- daily_logs, symptom_logs, medication_checks, challenge_progress enforce one row per user per day/object via UNIQUE constraints.
- All timestamps are timestamptz with sensible defaults.
*/

-- 1. profiles
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text,
  age int,
  height_cm numeric,
  weight_kg numeric,
  diagnosis_status text DEFAULT 'suspected',
  cycle_length_days int,
  symptoms text[] DEFAULT '{}',
  diet text,
  activity_level text,
  sleep_hours numeric,
  goals text[] DEFAULT '{}',
  notification_prefs jsonb DEFAULT '{}'::jsonb,
  theme text DEFAULT 'light',
  accessibility jsonb DEFAULT '{}'::jsonb,
  onboarding_completed boolean DEFAULT false,
  streak_count int DEFAULT 0,
  last_active_date date,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_profile" ON profiles;
CREATE POLICY "select_own_profile" ON profiles FOR SELECT
  TO authenticated USING (auth.uid() = id);
DROP POLICY IF EXISTS "insert_own_profile" ON profiles;
CREATE POLICY "insert_own_profile" ON profiles FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = id);
DROP POLICY IF EXISTS "update_own_profile" ON profiles;
CREATE POLICY "update_own_profile" ON profiles FOR UPDATE
  TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
DROP POLICY IF EXISTS "delete_own_profile" ON profiles;
CREATE POLICY "delete_own_profile" ON profiles FOR DELETE
  TO authenticated USING (auth.uid() = id);

-- 2. daily_logs
CREATE TABLE IF NOT EXISTS daily_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  log_date date NOT NULL DEFAULT CURRENT_DATE,
  hydration_glasses int DEFAULT 0,
  hydration_ml int DEFAULT 0,
  protein_g int DEFAULT 0,
  fibre_g int DEFAULT 0,
  carbs_g int DEFAULT 0,
  fat_g int DEFAULT 0,
  fruit_veg_servings int DEFAULT 0,
  activity_minutes int DEFAULT 0,
  activity_type text,
  strength_minutes int DEFAULT 0,
  sleep_hours numeric,
  sleep_quality int,
  mood text,
  mood_note text,
  stress_level int,
  health_score numeric DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE (user_id, log_date)
);
ALTER TABLE daily_logs ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_daily_logs_user_date ON daily_logs (user_id, log_date DESC);

DROP POLICY IF EXISTS "select_own_daily_logs" ON daily_logs;
CREATE POLICY "select_own_daily_logs" ON daily_logs FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_daily_logs" ON daily_logs;
CREATE POLICY "insert_own_daily_logs" ON daily_logs FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_daily_logs" ON daily_logs;
CREATE POLICY "update_own_daily_logs" ON daily_logs FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_daily_logs" ON daily_logs;
CREATE POLICY "delete_own_daily_logs" ON daily_logs FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

-- 3. symptom_logs
CREATE TABLE IF NOT EXISTS symptom_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  log_date date NOT NULL DEFAULT CURRENT_DATE,
  symptoms jsonb DEFAULT '{}'::jsonb,
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE (user_id, log_date)
);
ALTER TABLE symptom_logs ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_symptom_logs_user_date ON symptom_logs (user_id, log_date DESC);

DROP POLICY IF EXISTS "select_own_symptom_logs" ON symptom_logs;
CREATE POLICY "select_own_symptom_logs" ON symptom_logs FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_symptom_logs" ON symptom_logs;
CREATE POLICY "insert_own_symptom_logs" ON symptom_logs FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_symptom_logs" ON symptom_logs;
CREATE POLICY "update_own_symptom_logs" ON symptom_logs FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_symptom_logs" ON symptom_logs;
CREATE POLICY "delete_own_symptom_logs" ON symptom_logs FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

-- 4. period_cycles
CREATE TABLE IF NOT EXISTS period_cycles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  start_date date NOT NULL,
  end_date date,
  flow_level text,
  symptoms text[] DEFAULT '{}',
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);
ALTER TABLE period_cycles ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_period_cycles_user_start ON period_cycles (user_id, start_date DESC);

DROP POLICY IF EXISTS "select_own_period_cycles" ON period_cycles;
CREATE POLICY "select_own_period_cycles" ON period_cycles FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_period_cycles" ON period_cycles;
CREATE POLICY "insert_own_period_cycles" ON period_cycles FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_period_cycles" ON period_cycles;
CREATE POLICY "update_own_period_cycles" ON period_cycles FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_period_cycles" ON period_cycles;
CREATE POLICY "delete_own_period_cycles" ON period_cycles FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

-- 5. medications
CREATE TABLE IF NOT EXISTS medications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  dosage text,
  frequency text,
  time_of_day text[] DEFAULT '{}',
  notes text,
  active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);
ALTER TABLE medications ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_medications_user ON medications (user_id);

DROP POLICY IF EXISTS "select_own_medications" ON medications;
CREATE POLICY "select_own_medications" ON medications FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_medications" ON medications;
CREATE POLICY "insert_own_medications" ON medications FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_medications" ON medications;
CREATE POLICY "update_own_medications" ON medications FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_medications" ON medications;
CREATE POLICY "delete_own_medications" ON medications FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

-- 6. medication_checks
CREATE TABLE IF NOT EXISTS medication_checks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  medication_id uuid NOT NULL REFERENCES medications(id) ON DELETE CASCADE,
  check_date date NOT NULL DEFAULT CURRENT_DATE,
  taken boolean DEFAULT false,
  taken_at timestamptz,
  created_at timestamptz DEFAULT now(),
  UNIQUE (user_id, medication_id, check_date)
);
ALTER TABLE medication_checks ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_med_checks_user_date ON medication_checks (user_id, check_date DESC);

DROP POLICY IF EXISTS "select_own_medication_checks" ON medication_checks;
CREATE POLICY "select_own_medication_checks" ON medication_checks FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_medication_checks" ON medication_checks;
CREATE POLICY "insert_own_medication_checks" ON medication_checks FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_medication_checks" ON medication_checks;
CREATE POLICY "update_own_medication_checks" ON medication_checks FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_medication_checks" ON medication_checks;
CREATE POLICY "delete_own_medication_checks" ON medication_checks FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

-- 7. challenge_progress
CREATE TABLE IF NOT EXISTS challenge_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  challenge_id text NOT NULL,
  challenge_date date NOT NULL DEFAULT CURRENT_DATE,
  completed boolean DEFAULT false,
  completed_at timestamptz,
  created_at timestamptz DEFAULT now(),
  UNIQUE (user_id, challenge_id, challenge_date)
);
ALTER TABLE challenge_progress ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_challenge_progress_user_date ON challenge_progress (user_id, challenge_date DESC);

DROP POLICY IF EXISTS "select_own_challenge_progress" ON challenge_progress;
CREATE POLICY "select_own_challenge_progress" ON challenge_progress FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_challenge_progress" ON challenge_progress;
CREATE POLICY "insert_own_challenge_progress" ON challenge_progress FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_challenge_progress" ON challenge_progress;
CREATE POLICY "update_own_challenge_progress" ON challenge_progress FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_challenge_progress" ON challenge_progress;
CREATE POLICY "delete_own_challenge_progress" ON challenge_progress FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

-- 8. achievements
CREATE TABLE IF NOT EXISTS achievements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  achievement_id text NOT NULL,
  unlocked_at timestamptz DEFAULT now(),
  UNIQUE (user_id, achievement_id)
);
ALTER TABLE achievements ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_achievements_user ON achievements (user_id);

DROP POLICY IF EXISTS "select_own_achievements" ON achievements;
CREATE POLICY "select_own_achievements" ON achievements FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_achievements" ON achievements;
CREATE POLICY "insert_own_achievements" ON achievements FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_achievements" ON achievements;
CREATE POLICY "update_own_achievements" ON achievements FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_achievements" ON achievements;
CREATE POLICY "delete_own_achievements" ON achievements FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

-- 9. coach_messages
CREATE TABLE IF NOT EXISTS coach_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL,
  content text NOT NULL,
  created_at timestamptz DEFAULT now()
);
ALTER TABLE coach_messages ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_coach_messages_user ON coach_messages (user_id, created_at DESC);

DROP POLICY IF EXISTS "select_own_coach_messages" ON coach_messages;
CREATE POLICY "select_own_coach_messages" ON coach_messages FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_coach_messages" ON coach_messages;
CREATE POLICY "insert_own_coach_messages" ON coach_messages FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_coach_messages" ON coach_messages;
CREATE POLICY "update_own_coach_messages" ON coach_messages FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_coach_messages" ON coach_messages;
CREATE POLICY "delete_own_coach_messages" ON coach_messages FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

-- Auto-create a profile row when a new auth user signs up.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name', ''))
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
