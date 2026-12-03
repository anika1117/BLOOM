import { useEffect, useState, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';
import { TARGETS } from '@/lib/constants';
import type { DailyLog, SymptomLog, PeriodCycle, Medication, MedicationCheck, Achievement, ChallengeProgress } from '@/lib/types';
import {
  fetchDailyLog, fetchRecentLogs, upsertDailyLog, fetchSymptomLog, upsertSymptomLog,
  fetchCycles, fetchMedications, fetchMedChecks, toggleMedCheck,
  fetchChallengeProgress, setChallengeDone, fetchChallengeCount,
  fetchAchievements, unlockAchievement, bumpStreak,
} from '@/lib/api';
import { todayISO } from '@/lib/utils';

export interface DashboardData {
  todayLog: DailyLog | null;
  symptomLog: SymptomLog | null;
  cycles: PeriodCycle[];
  medications: Medication[];
  medChecks: MedicationCheck[];
  recentLogs: DailyLog[];
  achievements: Achievement[];
  challenge: ChallengeProgress | null;
  challengeCount: number;
  streak: number;
  loading: boolean;
  refresh: () => Promise<void>;
  // mutators
  updateLog: (patch: Partial<DailyLog>, date?: string) => Promise<void>;
  updateSymptoms: (symptoms: Record<string, number>, notes?: string, date?: string) => Promise<void>;
  toggleMed: (medId: string, taken: boolean, date?: string) => Promise<void>;
  markChallenge: (challengeId: string, completed: boolean, date?: string) => Promise<void>;
}

export function useDashboardData(): DashboardData {
  const { user, profile, refreshProfile } = useAuth();
  const [todayLog, setTodayLog] = useState<DailyLog | null>(null);
  const [symptomLog, setSymptomLog] = useState<SymptomLog | null>(null);
  const [cycles, setCycles] = useState<PeriodCycle[]>([]);
  const [medications, setMedications] = useState<Medication[]>([]);
  const [medChecks, setMedChecks] = useState<MedicationCheck[]>([]);
  const [recentLogs, setRecentLogs] = useState<DailyLog[]>([]);
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [challenge, setChallenge] = useState<ChallengeProgress | null>(null);
  const [challengeCount, setChallengeCount] = useState(0);
  const [streak, setStreak] = useState(0);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [log, symptoms, cyc, meds, checks, recent, ach, ch, chCount] = await Promise.all([
        fetchDailyLog(user.id),
        fetchSymptomLog(user.id),
        fetchCycles(user.id),
        fetchMedications(user.id),
        fetchMedChecks(user.id),
        fetchRecentLogs(user.id, 7),
        fetchAchievements(user.id),
        fetchChallengeProgress(user.id),
        fetchChallengeCount(user.id),
      ]);
      setTodayLog(log);
      setSymptomLog(symptoms);
      setCycles(cyc);
      setMedications(meds);
      setMedChecks(checks);
      setRecentLogs(recent);
      setAchievements(ach);
      setChallenge(ch);
      setChallengeCount(chCount);

      // Streak + achievement evaluation
      if (profile) {
        const newStreak = await bumpStreak(user.id, profile);
        setStreak(newStreak);
        await evaluateAchievements(user.id, newStreak, recent, cyc, chCount, ach, refreshProfile);
      }
    } catch (e) {
      console.error('dashboard load error', e);
    } finally {
      setLoading(false);
    }
  }, [user, profile, refreshProfile]);

  useEffect(() => { refresh(); }, [refresh]);

  const updateLog = useCallback(async (patch: Partial<DailyLog>, date = todayISO()) => {
    if (!user) return;
    const updated = await upsertDailyLog(user.id, date, patch);
    setTodayLog(updated);
    if (date === todayISO()) {
      setRecentLogs((prev) => {
        const without = prev.filter((l) => l.log_date !== date);
        return [updated as DailyLog, ...without].slice(0, 7);
      });
    }
  }, [user]);

  const updateSymptoms = useCallback(async (symptoms: Record<string, number>, notes?: string, date = todayISO()) => {
    if (!user) return;
    const updated = await upsertSymptomLog(user.id, date, symptoms, notes);
    setSymptomLog(updated);
  }, [user]);

  const toggleMed = useCallback(async (medId: string, taken: boolean, date = todayISO()) => {
    if (!user) return;
    await toggleMedCheck(user.id, medId, date, taken);
    setMedChecks((prev) => {
      const idx = prev.findIndex((c) => c.medication_id === medId && c.check_date === date);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], taken, taken_at: taken ? new Date().toISOString() : null };
        return copy;
      }
      return [...prev, {
        id: 'tmp-' + medId, user_id: user.id, medication_id: medId, check_date: date,
        taken, taken_at: taken ? new Date().toISOString() : null, created_at: new Date().toISOString(),
      }];
    });
  }, [user]);

  const markChallenge = useCallback(async (challengeId: string, completed: boolean, date = todayISO()) => {
    if (!user) return;
    await setChallengeDone(user.id, challengeId, date, completed);
    const newCount = completed ? challengeCount + 1 : Math.max(0, challengeCount - 1);
    setChallengeCount(newCount);
    setChallenge((c) => c
      ? { ...c, completed, completed_at: completed ? new Date().toISOString() : null }
      : { id: 'tmp', user_id: user.id, challenge_id: challengeId, challenge_date: date, completed, completed_at: completed ? new Date().toISOString() : null, created_at: new Date().toISOString() });
    if (completed && newCount >= 10) {
      await unlockAchievement(user.id, 'challenges_10');
      setAchievements((a) => a.some((x) => x.achievement_id === 'challenges_10') ? a : [...a, { id: 'tmp', user_id: user.id, achievement_id: 'challenges_10', unlocked_at: new Date().toISOString() }]);
    }
  }, [user, challengeCount]);

  return {
    todayLog, symptomLog, cycles, medications, medChecks, recentLogs, achievements,
    challenge, challengeCount, streak, loading, refresh,
    updateLog, updateSymptoms, toggleMed, markChallenge,
  };
}

async function evaluateAchievements(
  userId: string, streak: number, logs: DailyLog[], cycles: PeriodCycle[],
  challengeCount: number, existing: Achievement[], refreshProfile: () => Promise<void>,
) {
  const have = new Set(existing.map((a) => a.achievement_id));
  const tryUnlock = async (id: string) => {
    if (!have.has(id)) {
      await unlockAchievement(userId, id);
      have.add(id);
    }
  };
  if (logs.length > 0) await tryUnlock('first_log');
  if (streak >= 3) await tryUnlock('streak_3');
  if (streak >= 7) await tryUnlock('streak_7');
  if (streak >= 14) await tryUnlock('streak_14');
  if (streak >= 30) await tryUnlock('streak_30');
  if (streak >= 60) await tryUnlock('streak_60');
  if (cycles.length > 0) await tryUnlock('cycle_logged');
  if (challengeCount >= 10) await tryUnlock('challenges_10');
  const hydrationDays = logs.filter((l) => l.hydration_glasses >= TARGETS.hydration_glasses).length;
  if (hydrationDays >= 7) await tryUnlock('hydration_7');
  const sleepDays = logs.filter((l) => (l.sleep_hours ?? 0) >= TARGETS.sleep_hours).length;
  if (sleepDays >= 7) await tryUnlock('sleep_7');
  const moveDays = logs.filter((l) => l.activity_minutes >= 30).length;
  if (moveDays >= 7) await tryUnlock('move_7');
  const strengthDays = logs.filter((l) => l.strength_minutes > 0).length;
  if (strengthDays >= 5) await tryUnlock('strength_5');
  void refreshProfile;
}
