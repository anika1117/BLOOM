/*
# Bloom schema v3 — sleep, cycle, mood, medication enhancements

## New columns on `daily_logs`
- `bedtime` time — when user went to bed (e.g. '22:30')
- `wake_time` time — when user woke up (e.g. '07:00')

## New columns on `period_cycles`
- `pain_level` text — 'none' | 'mild' | 'moderate' | 'severe'
- `discharge` text — 'dry' | 'sticky' | 'creamy' | 'watery' | 'egg-white'
- `mood` text — mood id matching the mood catalogue

All nullable with defaults so existing rows are unaffected.
*/

ALTER TABLE daily_logs
  ADD COLUMN IF NOT EXISTS bedtime time,
  ADD COLUMN IF NOT EXISTS wake_time time;

ALTER TABLE period_cycles
  ADD COLUMN IF NOT EXISTS pain_level text DEFAULT 'none',
  ADD COLUMN IF NOT EXISTS discharge text,
  ADD COLUMN IF NOT EXISTS mood text;
