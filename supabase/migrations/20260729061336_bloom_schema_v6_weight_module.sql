/*
# Bloom schema v6 — Weight module: calorie logging + weight notes

## Changes
1. `daily_logs` table
   - Added `calories_consumed` column (integer, default 0) — tracks total daily calorie intake
2. `weight_history` table
   - Added `notes` column (text, nullable) — optional notes on weight entries
     e.g. "Felt energetic", "Period week", "Started strength training"
3. New `calorie_log` table
   - Stores individual calorie entries (breakfast, lunch, dinner, snacks, custom)
   - Columns: id, user_id, log_date, label, calories, created_at
   - Unique constraint on (user_id, log_date, label) to prevent duplicate meal labels per day
     — actually no, users may add multiple snacks. So no unique constraint.
4. Security
   - `calorie_log` has RLS enabled with owner-scoped CRUD for authenticated users
   - `user_id` defaults to `auth.uid()` on insert
5. Indexes
   - `idx_calorie_log_user` on `calorie_log(user_id, log_date DESC)` for fast daily queries
*/

-- Add calories_consumed to daily_logs
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns
    WHERE table_name = 'daily_logs' AND column_name = 'calories_consumed') THEN
    ALTER TABLE daily_logs ADD COLUMN calories_consumed integer NOT NULL DEFAULT 0;
  END IF;
END $$;

-- Add notes to weight_history
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns
    WHERE table_name = 'weight_history' AND column_name = 'notes') THEN
    ALTER TABLE weight_history ADD COLUMN notes text;
  END IF;
END $$;

-- Create calorie_log table
CREATE TABLE IF NOT EXISTS calorie_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES profiles(id) ON DELETE CASCADE,
  log_date date NOT NULL DEFAULT CURRENT_DATE,
  label text NOT NULL DEFAULT 'snack',
  calories integer NOT NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE calorie_log ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_calories" ON calorie_log;
CREATE POLICY "select_own_calories" ON calorie_log FOR SELECT
  TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_calories" ON calorie_log;
CREATE POLICY "insert_own_calories" ON calorie_log FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_calories" ON calorie_log;
CREATE POLICY "delete_own_calories" ON calorie_log FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_calorie_log_user ON calorie_log(user_id, log_date DESC);