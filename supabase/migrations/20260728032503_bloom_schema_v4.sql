/*
# Bloom schema v4 — personalization + notifications + gamification

## New columns on `profiles`
- `preferred_wake_time` time — user's preferred morning time
- `preferred_sleep_time` time — user's preferred bedtime
- `language` text — language preference (default 'en', architecture supports future i18n)
- `reminders_enabled` boolean — master reminder toggle (default true)
- `reminder_frequency` text — 'minimal' | 'balanced' | 'supportive' (default 'balanced')

## New table: `notifications`
Stores in-app notifications (smart notification system, Chapter 24).
*/

ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS preferred_wake_time time,
  ADD COLUMN IF NOT EXISTS preferred_sleep_time time,
  ADD COLUMN IF NOT EXISTS language text DEFAULT 'en',
  ADD COLUMN IF NOT EXISTS reminders_enabled boolean DEFAULT true,
  ADD COLUMN IF NOT EXISTS reminder_frequency text DEFAULT 'balanced';

CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title text NOT NULL,
  body text NOT NULL,
  category text NOT NULL DEFAULT 'general',
  icon text DEFAULT '🌸',
  read boolean DEFAULT false,
  action_route text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "select_own_notifications" ON notifications FOR SELECT
  TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "insert_own_notifications" ON notifications FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update_own_notifications" ON notifications FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "delete_own_notifications" ON notifications FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_notifications_user_unread
  ON notifications(user_id) WHERE read = false;
