import { supabase } from './supabase';
import type {
  Profile, DailyLog, SymptomLog, PeriodCycle, Medication, MedicationCheck,
  ChallengeProgress, Achievement, CoachMessage, WeightEntry, WellnessSession, CalorieEntry,
} from './types';
import { todayISO, isoDate, addDays, computeHealthScore } from './utils';

// ----- Profile
export async function fetchProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();
  if (error) throw error;
  return data as Profile | null;
}

export async function ensureProfile(userId: string, fullName = ''): Promise<Profile | null> {
  const existing = await fetchProfile(userId);
  if (existing) return existing;
  const { error } = await supabase
    .from('profiles')
    .upsert({ id: userId, full_name: fullName }, { onConflict: 'id', ignoreDuplicates: true });
  if (error) throw error;
  return fetchProfile(userId);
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
  const { data, error } = await supabase
    .from('daily_logs')
    .select('*')
    .eq('user_id', userId)
    .eq('log_date', date)
    .maybeSingle();
  if (error) throw error;
  return data as DailyLog | null;
}

export async function fetchRecentLogs(userId: string, days = 7): Promise<DailyLog[]> {
  const { data, error } = await supabase
    .from('daily_logs')
    .select('*')
    .eq('user_id', userId)
    .order('log_date', { ascending: false })
    .limit(days);
  if (error) throw error;
  return (data ?? []) as DailyLog[];
}

export async function fetchLogsRange(userId: string, startDate: string, endDate: string): Promise<DailyLog[]> {
  const { data, error } = await supabase
    .from('daily_logs')
    .select('*')
    .eq('user_id', userId)
    .gte('log_date', startDate)
    .lte('log_date', endDate)
    .order('log_date', { ascending: true });
  if (error) throw error;
  return (data ?? []) as DailyLog[];
}

export async function upsertDailyLog(userId: string, date: string, patch: Partial<DailyLog>): Promise<DailyLog | null> {
  const { error } = await supabase
    .from('daily_logs')
    .upsert(
      { ...patch, user_id: userId, log_date: date, updated_at: new Date().toISOString() },
      { onConflict: 'user_id,log_date' },
    );
  if (error) throw error;
  const updated = await recalculateDailyLogHealthScore(userId, date);
  if (!updated) throw new Error('The daily log was removed before its health score could be refreshed. Please retry.');
  return updated;
}

const HEALTH_SCORE_FIELDS = [
  'hydration_glasses', 'protein_g', 'fibre_g', 'fruit_veg_servings', 'sleep_hours',
  'steps', 'strength_minutes', 'walking_minutes', 'activity_minutes', 'mood',
] as const;

// Recompute the score using compare-and-set filters over every input field.
// This keeps a concurrent daily-log edit from being overwritten by a stale score.
export async function recalculateDailyLogHealthScore(userId: string, date: string): Promise<DailyLog | null> {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const { data, error } = await supabase
      .from('daily_logs')
      .select('*')
      .eq('user_id', userId)
      .eq('log_date', date)
      .maybeSingle();
    if (error) throw error;
    if (!data) return null;

    const row = data as DailyLog;
    const healthScore = computeHealthScore(row);
    if (row.health_score === healthScore) return row;

    let update = supabase
      .from('daily_logs')
      .update({ health_score: healthScore, updated_at: new Date().toISOString() })
      .eq('id', row.id);
    for (const field of HEALTH_SCORE_FIELDS) {
      const value = row[field];
      update = value == null ? update.is(field, null) : update.eq(field, value);
    }
    const { data: updated, error: updateError } = await update.select().maybeSingle();
    if (updateError) throw updateError;
    if (updated) return updated as DailyLog;
  }

  throw new Error('The daily log changed repeatedly while its health score was being saved. Please retry.');
}

// ----- Symptom logs
export async function fetchSymptomLog(userId: string, date = todayISO()): Promise<SymptomLog | null> {
  const { data, error } = await supabase
    .from('symptom_logs')
    .select('*')
    .eq('user_id', userId)
    .eq('log_date', date)
    .maybeSingle();
  if (error) throw error;
  return data as SymptomLog | null;
}

export async function upsertSymptomLog(userId: string, date: string, symptoms: Record<string, number>, notes?: string): Promise<SymptomLog | null> {
  const { data, error } = await supabase
    .from('symptom_logs')
    .upsert(
      { user_id: userId, log_date: date, symptoms, ...(notes === undefined ? {} : { notes }), updated_at: new Date().toISOString() },
      { onConflict: 'user_id,log_date' },
    )
    .select()
    .single();
  if (error) throw error;
  return data as SymptomLog | null;
}

// ----- Period cycles
export async function fetchCycles(userId: string): Promise<PeriodCycle[]> {
  const { data, error } = await supabase
    .from('period_cycles')
    .select('*')
    .eq('user_id', userId)
    .order('start_date', { ascending: false });
  if (error) throw error;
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
  const { data, error } = await supabase
    .from('medications')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: true });
  if (error) throw error;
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
  const { data, error } = await supabase
    .from('medication_checks')
    .select('*')
    .eq('user_id', userId)
    .eq('check_date', date);
  if (error) throw error;
  return (data ?? []) as MedicationCheck[];
}

export async function toggleMedCheck(userId: string, medicationId: string, date: string, taken: boolean): Promise<void> {
  const { data: existing, error: fetchError } = await supabase
    .from('medication_checks')
    .select('id')
    .eq('user_id', userId)
    .eq('medication_id', medicationId)
    .eq('check_date', date)
    .maybeSingle();
  if (fetchError) throw fetchError;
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
  const { data, error } = await supabase
    .from('challenge_progress')
    .select('*')
    .eq('user_id', userId)
    .eq('challenge_date', date)
    .maybeSingle();
  if (error) throw error;
  return data as ChallengeProgress | null;
}

export async function fetchChallengeCount(userId: string): Promise<number> {
  const { count, error } = await supabase
    .from('challenge_progress')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('completed', true);
  if (error) throw error;
  return count ?? 0;
}

export async function setChallengeDone(userId: string, challengeId: string, date: string, completed: boolean): Promise<void> {
  const { data: existing, error: fetchError } = await supabase
    .from('challenge_progress')
    .select('id')
    .eq('user_id', userId)
    .eq('challenge_id', challengeId)
    .eq('challenge_date', date)
    .maybeSingle();
  if (fetchError) throw fetchError;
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
  const { data, error } = await supabase
    .from('achievements')
    .select('*')
    .eq('user_id', userId);
  if (error) throw error;
  return (data ?? []) as Achievement[];
}

export async function unlockAchievement(userId: string, achievementId: string): Promise<void> {
  const { error } = await supabase
    .from('achievements')
    .insert({ user_id: userId, achievement_id: achievementId })
    .select('id')
    .maybeSingle();
  // ignore duplicate errors (UNIQUE constraint)
  if (error && error.code !== '23505') throw error;
}

// ----- Weight history
export async function fetchWeightHistory(userId: string): Promise<WeightEntry[]> {
  const { data, error } = await supabase
    .from('weight_history')
    .select('*')
    .eq('user_id', userId)
    .order('log_date', { ascending: false })
    .limit(365);
  if (error) throw error;
  return (data ?? []) as WeightEntry[];
}

export async function logWeight(userId: string, weightKg: number, date = todayISO(), notes?: string): Promise<WeightEntry> {
  const { data, error } = await supabase
    .from('weight_history')
    .upsert(
      { user_id: userId, weight_kg: weightKg, log_date: date, notes: notes ?? null },
      { onConflict: 'user_id,log_date' },
    )
    .select()
    .single();
  if (error) throw error;
  return data as WeightEntry;
}

// ----- Calorie log
export async function fetchCalorieEntries(userId: string, date = todayISO()): Promise<CalorieEntry[]> {
  const { data, error } = await supabase
    .from('calorie_log')
    .select('*')
    .eq('user_id', userId)
    .eq('log_date', date)
    .order('created_at', { ascending: true });
  if (error) throw error;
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
  const { data, error } = await supabase
    .from('wellness_sessions')
    .select('*')
    .eq('user_id', userId)
    .order('completed_at', { ascending: false })
    .limit(limit);
  if (error) throw error;
  return (data ?? []) as WellnessSession[];
}

export async function logWellnessSession(userId: string, session: { type: WellnessSession['type']; name: string; duration_minutes: number }): Promise<WellnessSession> {
  const { data, error } = await supabase
    .from('wellness_sessions')
    .insert({ user_id: userId, type: session.type, name: session.name, duration_minutes: session.duration_minutes })
    .select()
    .single();
  if (error) throw error;
  return data as WellnessSession;
}

// ----- Coach messages
export async function fetchCoachMessages(userId: string): Promise<CoachMessage[]> {
  const pageSize = 500;
  const messages: CoachMessage[] = [];

  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await supabase
      .from('coach_messages')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: true })
      .order('id', { ascending: true })
      .range(offset, offset + pageSize - 1);
    if (error) throw error;

    const page = (data ?? []) as CoachMessage[];
    messages.push(...page);
    if (page.length < pageSize) return messages;
  }
}

export async function addCoachMessage(
  userId: string,
  role: 'user' | 'coach',
  content: string,
  messageId: string = globalThis.crypto.randomUUID(),
): Promise<CoachMessage> {
  const { data, error } = await supabase
    .from('coach_messages')
    .upsert(
      { id: messageId, user_id: userId, role, content },
      { onConflict: 'id' },
    )
    .select('*')
    .single();
  if (error) throw error;
  if (!data) throw new Error('The coach message was not returned after saving.');
  return data as CoachMessage;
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
  const yISO = isoDate(addDays(new Date(), -1));
  let newStreak = 1;
  if (profile.last_active_date === yISO) newStreak = (profile.streak_count ?? 0) + 1;
  await updateProfile(userId, { streak_count: newStreak, last_active_date: today });
  return newStreak;
}
