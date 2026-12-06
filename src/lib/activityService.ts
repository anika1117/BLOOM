import { supabase } from './supabase';
import type { DailyLog } from './types';
import { todayISO } from './utils';
import { recalculateDailyLogHealthScore } from './api';
import type { ActivityType, Intensity, Pace } from './activityEngine';

// One row per activity session. Daily totals on daily_logs are recomputed from
// these rows so every screen (rings, cards, reports) shows the same numbers.

export interface ActivitySession {
  id: string;
  user_id: string;
  log_date: string;
  activity_type: ActivityType;
  subtype: string | null;
  duration_minutes: number;
  duration_source: 'entered' | 'estimated';
  steps: number;
  steps_source: 'entered' | 'estimated';
  intensity: string | null;
  pace: string | null;
  distance_km: number | null;
  distance_source: 'entered' | 'estimated' | null;
  calories_estimated: number | null;
  calories_manual: number | null;
  calories_final: number;
  calc_source: 'estimated' | 'manual';
  calc_inputs: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export type NewSession = Omit<ActivitySession, 'id' | 'user_id' | 'log_date' | 'created_at' | 'updated_at'>;

const recomputationQueues = new Map<string, Promise<DailyLog | null>>();

export async function fetchSessionsForDate(userId: string, date: string): Promise<ActivitySession[]> {
  const { data, error } = await supabase
    .from('activity_sessions')
    .select('*')
    .eq('user_id', userId)
    .eq('log_date', date)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return (data ?? []) as ActivitySession[];
}

export async function fetchSessionsRange(userId: string, start: string, end: string): Promise<ActivitySession[]> {
  const { data, error } = await supabase
    .from('activity_sessions')
    .select('*')
    .eq('user_id', userId)
    .gte('log_date', start)
    .lte('log_date', end)
    .order('log_date', { ascending: true });
  if (error) throw error;
  return (data ?? []) as ActivitySession[];
}

export async function updateSession(id: string, patch: Partial<NewSession>): Promise<void> {
  const { error } = await supabase
    .from('activity_sessions')
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq('id', id);
  if (error) throw error;
}

export async function deleteSession(id: string): Promise<void> {
  const { error } = await supabase.from('activity_sessions').delete().eq('id', id);
  if (error) throw error;
}

// Insert a session and recompute the day's aggregate daily_logs row from all of
// that day's sessions. Returns the fresh DailyLog (or null if insert failed).
export async function addSessionAndRecompute(
  userId: string,
  session: NewSession,
  date: string = todayISO(),
  sessionId: string = globalThis.crypto.randomUUID(),
): Promise<DailyLog | null> {
  const { error } = await supabase
    .from('activity_sessions')
    .upsert(
      { id: sessionId, user_id: userId, ...session, log_date: date },
      { onConflict: 'id' },
    );
  if (error) throw error;
  return recomputeDailyLog(userId, date);
}

// Recompute the daily_logs aggregate for a date from the day's sessions.
// Called after every insert, update or delete so totals can never drift.
export async function recomputeDailyLog(userId: string, date: string): Promise<DailyLog | null> {
  const key = `${userId}:${date}`;
  const execute = async () => {
    const previous = recomputationQueues.get(key) ?? Promise.resolve(null);
    const current = previous.catch(() => null).then(() => recomputeDailyLogNow(userId, date));
    recomputationQueues.set(key, current);
    try {
      return await current;
    } finally {
      if (recomputationQueues.get(key) === current) recomputationQueues.delete(key);
    }
  };

  // Web Locks also serialize recomputations across tabs on this origin. The
  // in-memory queue remains the fallback for browsers without LockManager.
  if (typeof navigator !== 'undefined' && navigator.locks) {
    return navigator.locks.request(`bloom-activity:${key}`, execute);
  }
  return execute();
}

async function recomputeDailyLogNow(userId: string, date: string): Promise<DailyLog | null> {
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const sessions = await fetchSessionsForDate(userId, date);
    const totals = aggregateSessions(sessions);

    const { data: existing, error: fetchError } = await supabase
      .from('daily_logs')
      .select('*')
      .eq('user_id', userId)
      .eq('log_date', date)
      .maybeSingle();
    if (fetchError) throw fetchError;
    if (totals.isEmpty && !existing) return null; // nothing logged that day; don't create a row

    const { error } = await supabase
      .from('daily_logs')
      .upsert(
        {
          user_id: userId,
          log_date: date,
          steps: totals.steps,
          walking_minutes: totals.walkingMinutes,
          strength_minutes: totals.strengthMinutes,
          activity_minutes: totals.otherMinutes,
          calories_burned: totals.calories,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id,log_date' },
      );
    if (error) throw error;

    // If another tab/device changed sessions while this aggregate was in
    // flight, don't return its stale totals. Retry from the latest session set.
    const latestTotals = aggregateSessions(await fetchSessionsForDate(userId, date));
    const totalsMatch = latestTotals.steps === totals.steps
      && latestTotals.walkingMinutes === totals.walkingMinutes
      && latestTotals.strengthMinutes === totals.strengthMinutes
      && latestTotals.otherMinutes === totals.otherMinutes
      && latestTotals.calories === totals.calories;
    if (!totalsMatch) continue;

    const updated = await recalculateDailyLogHealthScore(userId, date);
    if (!updated) throw new Error('The activity totals were saved, but the daily log disappeared before its health score could be refreshed.');
    return updated;
  }

  throw new Error('Activity changed repeatedly while its daily totals were being recomputed. Please retry.');
}

export interface ActivityTotals {
  steps: number;
  walkingMinutes: number;
  strengthMinutes: number;
  otherMinutes: number;
  calories: number;
  isEmpty: boolean;
}

// The single aggregation used by today view, dashboard and reports.
export function aggregateSessions(sessions: ActivitySession[]): ActivityTotals {
  let steps = 0, walkingMinutes = 0, strengthMinutes = 0, otherMinutes = 0, calories = 0;
  for (const s of sessions) {
    steps += s.steps ?? 0;
    if (s.activity_type === 'walking') walkingMinutes += Number(s.duration_minutes ?? 0);
    else if (s.activity_type === 'strength') strengthMinutes += Number(s.duration_minutes ?? 0);
    else otherMinutes += Number(s.duration_minutes ?? 0);
    calories += Number(s.calories_final ?? 0);
  }
  return {
    steps: Math.round(steps),
    walkingMinutes: Math.round(walkingMinutes),
    strengthMinutes: Math.round(strengthMinutes),
    otherMinutes: Math.round(otherMinutes),
    calories: Math.round(calories),
    isEmpty: sessions.length === 0,
  };
}

// ----- Session builders (keep forms simple; engine does the math) -----
interface BuildOpts {
  type: ActivityType;
  subtype?: string;
  intensity?: Intensity | Pace;
  durationMinutes: number;
  durationSource?: 'entered' | 'estimated';
  steps?: number;
  stepsSource?: 'entered' | 'estimated';
  distanceKm?: number | null;
  distanceSource?: 'entered' | 'estimated' | null;
  weightKg: number | null;
  manualCalories?: number | null;
  met: number | null;
  estimate: number;
  method: string;
}

export function buildSession(o: BuildOpts): NewSession {
  const useManual = o.manualCalories != null && o.manualCalories > 0;
  return {
    activity_type: o.type,
    subtype: o.subtype ?? null,
    duration_minutes: o.durationMinutes,
    duration_source: o.durationSource ?? 'entered',
    steps: o.steps ?? 0,
    steps_source: o.stepsSource ?? 'entered',
    intensity: o.intensity ?? null,
    pace: typeof o.intensity === 'string' ? o.intensity : null,
    distance_km: o.distanceKm ?? null,
    distance_source: o.distanceSource ?? null,
    calories_estimated: o.estimate,
    calories_manual: useManual ? o.manualCalories! : null,
    calories_final: useManual ? o.manualCalories! : o.estimate,
    calc_source: useManual ? 'manual' : 'estimated',
    calc_inputs: {
      method: o.method,
      met: o.met,
      weight_kg: o.weightKg,
      duration_minutes: o.durationMinutes,
      subtype: o.subtype ?? null,
      intensity: o.intensity ?? null,
    },
  };
}
