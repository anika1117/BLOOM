export type DiagnosisStatus = 'diagnosed' | 'suspected' | 'not_sure';
export type Diet = 'vegetarian' | 'non_vegetarian' | 'vegan';
export type EggPref = 'yes' | 'no';
export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active';
export type Mood = 'happy' | 'calm' | 'motivated' | 'neutral' | 'sad' | 'anxious' | 'angry' | 'stressed';
export type Theme = 'light' | 'dark';
export type ReminderFrequency = 'minimal' | 'balanced' | 'supportive';
export type HydrationUnit = 'glasses' | 'ml' | 'litres';

export interface Profile {
  id: string;
  full_name: string;
  age: number | null;
  height_cm: number | null;
  weight_kg: number | null;
  starting_weight_kg: number | null;
  diagnosis_status: DiagnosisStatus;
  cycle_length_days: number | null;
  symptoms: string[];
  diet: Diet | null;
  eats_eggs: EggPref | null;
  activity_level: ActivityLevel | null;
  sleep_hours: number | null;
  goals: string[];
  notification_prefs: Record<string, boolean>;
  theme: Theme;
  onboarding_completed: boolean;
  streak_count: number;
  last_active_date: string | null;
  // v2 personalisation
  hydration_unit: HydrationUnit;
  hydration_goal_ml: number;
  protein_goal_g: number;
  goal_weight_kg: number | null;
  preferred_exercise: string;
  // v4 personalization
  preferred_wake_time: string | null;
  preferred_sleep_time: string | null;
  language: string;
  reminders_enabled: boolean;
  reminder_frequency: ReminderFrequency;
  created_at: string;
  updated_at: string;
}

export interface DailyLog {
  id: string;
  user_id: string;
  log_date: string;
  hydration_glasses: number;
  hydration_ml: number;
  protein_g: number;
  fibre_g: number;
  carbs_g: number;
  fat_g: number;
  fruit_veg_servings: number;
  activity_minutes: number;
  activity_type: string | null;
  strength_minutes: number;
  sleep_hours: number | null;
  sleep_quality: number | null;
  bedtime: string | null;
  wake_time: string | null;
  mood: Mood | null;
  mood_note: string | null;
  stress_level: number | null;
  health_score: number;
  // v2 activity
  steps: number;
  calories_burned: number;
  walking_minutes: number;
  // v6 weight module
  calories_consumed: number;
  created_at: string;
  updated_at: string;
}

export interface SymptomLog {
  id: string;
  user_id: string;
  log_date: string;
  symptoms: Record<string, number>;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface PeriodCycle {
  id: string;
  user_id: string;
  start_date: string;
  end_date: string | null;
  flow_level: string | null;
  pain_level: string | null;
  discharge: string | null;
  mood: string | null;
  symptoms: string[];
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface Medication {
  id: string;
  user_id: string;
  name: string;
  dosage: string;
  frequency: string;
  time_of_day: string[];
  notes: string;
  active: boolean;
  created_at: string;
  updated_at: string;
}

export interface MedicationCheck {
  id: string;
  user_id: string;
  medication_id: string;
  check_date: string;
  taken: boolean;
  taken_at: string | null;
  created_at: string;
}

export interface ChallengeProgress {
  id: string;
  user_id: string;
  challenge_id: string;
  challenge_date: string;
  completed: boolean;
  completed_at: string | null;
  created_at: string;
}

export interface Achievement {
  id: string;
  user_id: string;
  achievement_id: string;
  unlocked_at: string;
}

export interface CoachMessage {
  id: string;
  user_id: string;
  role: 'user' | 'coach';
  content: string;
  created_at: string;
}

export interface Notification {
  id: string;
  user_id: string;
  title: string;
  body: string;
  category: string;
  icon: string;
  read: boolean;
  action_route: string | null;
  created_at: string;
}

export interface OnboardingData {
  full_name: string;
  age: number | null;
  height_cm: number | null;
  weight_kg: number | null;
  diagnosis_status: DiagnosisStatus;
  cycle_length_days: number | null;
  symptoms: string[];
  diet: Diet | null;
  eats_eggs: EggPref | null;
  activity_level: ActivityLevel | null;
  sleep_hours: number | null;
  goals: string[];
  notification_prefs: Record<string, boolean>;
  theme: Theme;
  hydration_unit: HydrationUnit;
  hydration_goal_ml: number;
  protein_goal_g: number;
  goal_weight_kg: number | null;
  preferred_exercise: string;
  preferred_wake_time: string | null;
  preferred_sleep_time: string | null;
  language: string;
  reminders_enabled: boolean;
  reminder_frequency: ReminderFrequency;
}

export interface WeightEntry {
  id: string;
  user_id: string;
  weight_kg: number;
  log_date: string;
  notes: string | null;
  created_at: string;
}

export interface CalorieEntry {
  id: string;
  user_id: string;
  log_date: string;
  label: string;
  calories: number;
  created_at: string;
}

export interface WellnessSession {
  id: string;
  user_id: string;
  type: 'breathing' | 'meditation' | 'stretching' | 'bedtime';
  name: string;
  duration_minutes: number;
  completed_at: string;
}
