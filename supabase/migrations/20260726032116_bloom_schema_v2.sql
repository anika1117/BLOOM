/*
# Bloom schema v2 — enhanced hydration, nutrition, activity

Adds personalisation columns for the Water, Protein, and Activity modules.

## New columns on `profiles`
- `hydration_unit` text — display preference: glasses, ml, or litres (default 'glasses')
- `hydration_goal_ml` int — custom daily hydration goal in millilitres (default 4000 = 4 litres)
- `protein_goal_g` int — custom daily protein goal in grams (default derived from weight × 1)
- `goal_weight_kg` numeric — target weight for weight-goal users
- `preferred_exercise` text — favourite exercise type for activity suggestions

## New columns on `daily_logs`
- `steps` int — daily step count
- `calories_burned` int — estimated calories burned from activity
- `walking_minutes` int — walking-specific minutes

All new columns are nullable / have defaults so existing rows are unaffected.
*/

-- profiles additions
ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS hydration_unit text DEFAULT 'glasses',
  ADD COLUMN IF NOT EXISTS hydration_goal_ml int DEFAULT 4000,
  ADD COLUMN IF NOT EXISTS protein_goal_g int DEFAULT 75,
  ADD COLUMN IF NOT EXISTS goal_weight_kg numeric,
  ADD COLUMN IF NOT EXISTS preferred_exercise text DEFAULT 'walk';

-- daily_logs additions
ALTER TABLE daily_logs
  ADD COLUMN IF NOT EXISTS steps int DEFAULT 0,
  ADD COLUMN IF NOT EXISTS calories_burned int DEFAULT 0,
  ADD COLUMN IF NOT EXISTS walking_minutes int DEFAULT 0;
