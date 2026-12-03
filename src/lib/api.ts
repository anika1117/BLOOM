import { supabase } from './supabase';
import type {
  Profile, DailyLog, SymptomLog, PeriodCycle, Medication, MedicationCheck,
  ChallengeProgress, Achievement, CoachMessage, WeightEntry, WellnessSession, CalorieEntry,
} from './types';
import { todayISO, computeHealthScore } from './utils';

// ----- Profile
export async function fetchProfile(userId: string): Promise<Profile | null> {
  const { data } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();
  return data as Profile | null;
}

export async function updateProfile(userId: string, patch: Partial<Profile>): Promise<Profile | null> {
  const { data, error } = await supabase
    .from('profiles')
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq('id', userId)
    .select()
    .maybeSingle();
  if (error) throw error;
  return data as Profile | null;
}

export async function completeOnboarding(userId: string, data: Partial<Profile>): Promise<Profile | null> {
  return updateProfile(userId, { ...data, onboarding_completed: true, updated_at: new Date().toISOString() });
}

// ----- Daily logs
export async function fetchDailyLog(userId: string, date = todayISO()): Promise<DailyLog | null> {
  const { data } = await supabase
    .from('daily_logs')
    .select('*')
    .eq('user_id', userId)
    .eq('log_date', date)
    .maybeSingle();
  return data as DailyLog | null;
}

export async function fetchRecentLogs(userId: string, days = 7): Promise<DailyLog[]> {
  const { data } = await supabase
    .from('daily_logs')
    .select('*')
    .eq('user_id', userId)
    .order('log_date', { ascending: false })
    .limit(days);
  return (data ?? []) as DailyLog[];
}

export async function fetchLogsRange(userId: string, startDate: string, endDate: string): Promise<DailyLog[]> {
  const { data } = await supabase
    .from('daily_logs')
    .select('*')
    .eq('user_id', userId)
    .gte('log_date', startDate)
    .lte('log_date', endDate)
    .order('log_date', { ascending: true });
  return (data ?? []) as DailyLog[];
}

export async function upsertDailyLog(userId: string, date: string, patch: Partial<DailyLog>): Promise<DailyLog | null> {
  const existing = await fetchDailyLog(userId, date);
  const merged = { ...existing, ...patch, user_id: userId, log_date: date };
  merged.health_score = computeHealthScore(merged);
  if (existing) {
    const { data, error } = await supabase
      .from('daily_logs')
      .update({ ...patch, health_score: merged.health_score, updated_at: new Date().toISOString() })
      .eq('id', existing.id)
      .select()
      .maybeSingle();
    if (error) throw error;
    return data as DailyLog | null;
  }
  const { data, error } = await supabase
    .from('daily_logs')
    .insert({ ...merged })
    .select()
    .maybeSingle();
  if (error) throw error;
  return data as DailyLog | null;
}

// ----- Symptom logs
export async function fetchSymptomLog(userId: string, date = todayISO()): Promise<SymptomLog | null> {
  const { data } = await supabase
    .from('symptom_logs')
    .select('*')
    .eq('user_id', userId)
    .eq('log_date', date)
    .maybeSingle();
  return data as SymptomLog | null;
}

export async function upsertSymptomLog(userId: string, date: string, symptoms: Record<string, number>, notes?: string): Promise<SymptomLog | null> {
  const existing = await fetchSymptomLog(userId, date);
  if (existing) {
    const { data, error } = await supabase
      .from('symptom_logs')
      .update({ symptoms, notes: notes ?? existing.notes, updated_at: new Date().toISOString() })
      .eq('id', existing.id)
      .select()
      .maybeSingle();
    if (error) throw error;
    return data as SymptomLog | null;
  }
  const { data, error } = await supabase
    .from('symptom_logs')
    .insert({ user_id: userId, log_date: date, symptoms, notes: notes ?? null })
    .select()
    .maybeSingle();
  if (error) throw error;
  return data as SymptomLog | null;
}

// ----- Period cycles
export async function fetchCycles(userId: string): Promise<PeriodCycle[]> {
  const { data } = await supabase
    .from('period_cycles')
    .select('*')
    .eq('user_id', userId)
    .order('start_date', { ascending: false });
  return (data ?? []) as PeriodCycle[];
}

export async function addCycle(userId: string, cycle: Partial<PeriodCycle>): Promise<PeriodCycle | null> {
  const { data, error } = await supabase
    .from('period_cycles')
    .insert({ user_id: userId, ...cycle })
    .select()
    .maybeSingle();
  if (error) throw error;
  return data as PeriodCycle | null;
}

export async function updateCycle(id: string, patch: Partial<PeriodCycle>): Promise<void> {
  const { error } = await supabase
    .from('period_cycles')
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq('id', id);
  if (error) throw error;
}

export async function deleteCycle(id: string): Promise<void> {
  const { error } = await supabase.from('period_cycles').delete().eq('id', id);
  if (error) throw error;
}

// ----- Medications
export async function fetchMedications(userId: string): Promise<Medication[]> {
  const { data } = await supabase
    .from('medications')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: true });
  return (data ?? []) as Medication[];
}

export async function addMedication(userId: string, med: Partial<Medication>): Promise<Medication | null> {
  const { data, error } = await supabase
    .from('medications')
    .insert({ user_id: userId, ...med })
    .select()
    .maybeSingle();
  if (error) throw error;
  return data as Medication | null;
}

export async function updateMedication(id: string, patch: Partial<Medication>): Promise<void> {
  const { error } = await supabase
    .from('medications')
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq('id', id);
  if (error) throw error;
}

export async function deleteMedication(id: string): Promise<void> {
  const { error } = await supabase.from('medications').delete().eq('id', id);
  if (error) throw error;
}

// ----- Medication checks
export async function fetchMedChecks(userId: string, date = todayISO()): Promise<MedicationCheck[]> {
  const { data } = await supabase
    .from('medication_checks')
    .select('*')
    .eq('user_id', userId)
    .eq('check_date', date);
  return (data ?? []) as MedicationCheck[];
}

export async function toggleMedCheck(userId: string, medicationId: string, date: string, taken: boolean): Promise<void> {
  const { data: existing } = await supabase
    .from('medication_checks')
    .select('id')
    .eq('user_id', userId)
    .eq('medication_id', medicationId)
    .eq('check_date', date)
    .maybeSingle();
  if (existing) {
    const { error } = await supabase
      .from('medication_checks')
      .update({ taken, taken_at: taken ? new Date().toISOString() : null })
      .eq('id', existing.id);
    if (error) throw error;
  } else {
    const { error } = await supabase
      .from('medication_checks')
      .insert({ user_id: userId, medication_id: medicationId, check_date: date, taken, taken_at: taken ? new Date().toISOString() : null });
    if (error) throw error;
  }
}

// ----- Challenges
export async function fetchChallengeProgress(userId: string, date = todayISO()): Promise<ChallengeProgress | null> {
  const { data } = await supabase
    .from('challenge_progress')
    .select('*')
    .eq('user_id', userId)
    .eq('challenge_date', date)
    .maybeSingle();
  return data as ChallengeProgress | null;
}

export async function fetchChallengeCount(userId: string): Promise<number> {
  const { count } = await supabase
    .from('challenge_progress')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('completed', true);
  return count ?? 0;
}

export async function setChallengeDone(userId: string, challengeId: string, date: string, completed: boolean): Promise<void> {
  const { data: existing } = await supabase
    .from('challenge_progress')
    .select('id')
    .eq('user_id', userId)
    .eq('challenge_id', challengeId)
    .eq('challenge_date', date)
    .maybeSingle();
  if (existing) {
    const { error } = await supabase
      .from('challenge_progress')
      .update({ completed, completed_at: completed ? new Date().toISOString() : null })
      .eq('id', existing.id);
    if (error) throw error;
  } else {
    const { error } = await supabase
      .from('challenge_progress')
      .insert({ user_id: userId, challenge_id: challengeId, challenge_date: date, completed, completed_at: completed ? new Date().toISOString() : null });
    if (error) throw error;
  }
}

// ----- Achievements
export async function fetchAchievements(userId: string): Promise<Achievement[]> {
  const { data } = await supabase
    .from('achievements')
    .select('*')
    .eq('user_id', userId);
  return (data ?? []) as Achievement[];
}

export async function unlockAchievement(userId: string, achievementId: string): Promise<void> {
  await supabase
    .from('achievements')
    .insert({ user_id: userId, achievement_id: achievementId })
    .select('id')
    .maybeSingle();
  // ignore duplicate errors (UNIQUE constraint)
}

// ----- Weight history
export async function fetchWeightHistory(userId: string): Promise<WeightEntry[]> {
  const { data } = await supabase
    .from('weight_history')
    .select('*')
    .eq('user_id', userId)
    .order('log_date', { ascending: false })
    .limit(365);
  return (data ?? []) as WeightEntry[];
}

export async function logWeight(userId: string, weightKg: number, date = todayISO(), notes?: string): Promise<WeightEntry> {
  const { data, error } = await supabase
    .from('weight_history')
    .upsert({ user_id: userId, weight_kg: weightKg, log_date: date, notes: notes ?? null })
    .select()
    .single();
  if (error) throw error;
  return data as WeightEntry;
}

// ----- Calorie log
export async function fetchCalorieEntries(userId: string, date = todayISO()): Promise<CalorieEntry[]> {
  const { data } = await supabase
    .from('calorie_log')
    .select('*')
    .eq('user_id', userId)
    .eq('log_date', date)
    .order('created_at', { ascending: true });
  return (data ?? []) as CalorieEntry[];
}

export async function addCalorieEntry(userId: string, label: string, calories: number, date = todayISO()): Promise<CalorieEntry | null> {
  const { data, error } = await supabase
    .from('calorie_log')
    .insert({ user_id: userId, log_date: date, label, calories })
    .select()
    .maybeSingle();
  if (error) throw error;
  return data as CalorieEntry | null;
}

export async function deleteCalorieEntry(id: string): Promise<void> {
  const { error } = await supabase.from('calorie_log').delete().eq('id', id);
  if (error) throw error;
}

// ----- Wellness sessions
export async function fetchWellnessSessions(userId: string, limit = 100): Promise<WellnessSession[]> {
  const { data } = await supabase
    .from('wellness_sessions')
    .select('*')
    .eq('user_id', userId)
    .order('completed_at', { ascending: false })
    .limit(limit);
  return (data ?? []) as WellnessSession[];
}

export async function logWellnessSession(userId: string, session: { type: WellnessSession['type']; name: string; duration_minutes: number }): Promise<void> {
  const { error } = await supabase
    .from('wellness_sessions')
    .insert({ user_id: userId, type: session.type, name: session.name, duration_minutes: session.duration_minutes });
  if (error) throw error;
}

// ----- Coach messages
export async function fetchCoachMessages(userId: string, limit = 40): Promise<CoachMessage[]> {
  const { data } = await supabase
    .from('coach_messages')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: true })
    .limit(limit);
  return (data ?? []) as CoachMessage[];
}

export async function addCoachMessage(userId: string, role: 'user' | 'coach', content: string): Promise<void> {
  const { error } = await supabase
    .from('coach_messages')
    .insert({ user_id: userId, role, content });
  if (error) throw error;
}

export async function clearCoachMessages(userId: string): Promise<void> {
  const { error } = await supabase.from('coach_messages').delete().eq('user_id', userId);
  if (error) throw error;
}

// ----- Streak
export async function bumpStreak(userId: string, profile: Profile | null): Promise<number> {
  if (!profile) return 0;
  const today = todayISO();
  if (profile.last_active_date === today) return profile.streak_count ?? 0;
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yISO = yesterday.toISOString().slice(0, 10);
  let newStreak = 1;
  if (profile.last_active_date === yISO) newStreak = (profile.streak_count ?? 0) + 1;
  await updateProfile(userId, { streak_count: newStreak, last_active_date: today });
  return newStreak;
}
