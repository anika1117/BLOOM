import { useEffect, useMemo, useState, useCallback, useRef } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useNav } from '@/context/NavContext';
import { useToast } from '@/components/ui/Toast';
import { fetchDailyLog, fetchRecentLogs, fetchLogsRange } from '@/lib/api';
import type { DailyLog } from '@/lib/types';
import { WORKOUTS, ACTIVITY_TIPS } from '@/lib/moduleData';
import type { WorkoutSuggestion } from '@/lib/moduleData';
import { addSessionAndRecompute, aggregateSessions, fetchSessionsForDate, recomputeDailyLog, deleteSession, buildSession } from '@/lib/activityService';
import type { ActivitySession } from '@/lib/activityService';
import { estimateCalories, stepsToMinutes, minutesToSteps, walkingPaceToIntensity, cyclingIntensityFromSpeed } from '@/lib/activityEngine';
import type { ActivityType, Intensity, Pace } from '@/lib/activityEngine';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Sheet } from '@/components/ui/Sheet';
import { ErrorState } from '@/components/ui/Feedback';
import { ArrowLeft, Plus, TrendingUp, Flame, Sparkles, Footprints, Clock, Activity as ActivityIcon, Heart, Check, Trash2 } from 'lucide-react';
import { todayISO, pct, dayLabel, isoDate, addDays, dailyPick, totalActivityMinutes, consecutiveDayStreak } from '@/lib/utils';
import { TARGETS } from '@/lib/constants';
import { cn } from '@/lib/cn';

const ACTIVITIES = [
  { id: 'walking', label: 'Walking', emoji: '🚶', color: '#4fc397' },
  { id: 'strength', label: 'Strength', emoji: '🏋', color: '#7855e6' },
  { id: 'cycling', label: 'Cycling', emoji: '🚴', color: '#ff7335' },
  { id: 'swimming', label: 'Swimming', emoji: '🏊', color: '#4fc3ef' },
  { id: 'yoga', label: 'Yoga', emoji: '🧘', color: '#a98dff' },
  { id: 'running', label: 'Running', emoji: '🏃', color: '#ff619c' },
  { id: 'dance', label: 'Dance', emoji: '💃', color: '#ffb388' },
] as const;

const PACES: Pace[] = ['slow', 'moderate', 'fast'];
const INTENSITIES: Intensity[] = ['light', 'moderate', 'vigorous'];
const STRENGTH_TYPES = [
  { id: 'general', label: 'General Gym Workout' },
  { id: 'weightlifting', label: 'Weightlifting' },
  { id: 'resistance', label: 'Resistance Training' },
  { id: 'bodyweight', label: 'Bodyweight Training' },
  { id: 'circuit', label: 'Circuit Training' },
  { id: 'hiit', label: 'High-Intensity Strength' },
];
const SWIM_STYLES = [
  { id: 'freestyle', label: 'Freestyle' },
  { id: 'breaststroke', label: 'Breaststroke' },
  { id: 'backstroke', label: 'Backstroke' },
  { id: 'butterfly', label: 'Butterfly' },
  { id: 'recreational', label: 'General Recreational' },
];
const YOGA_STYLES = [
  { id: 'hatha', label: 'Hatha Yoga' },
  { id: 'vinyasa', label: 'Vinyasa Yoga' },
  { id: 'power', label: 'Power Yoga' },
  { id: 'ashtanga', label: 'Ashtanga Yoga' },
  { id: 'restorative', label: 'Restorative Yoga' },
  { id: 'gentle', label: 'Gentle Yoga' },
  { id: 'general', label: 'General Yoga' },
];
const DANCE_TYPES = [
  { id: 'general', label: 'General Dance' },
  { id: 'zumba', label: 'Zumba' },
  { id: 'aerobic', label: 'Aerobic Dance' },
  { id: 'hi_dance', label: 'High-Intensity Dance' },
  { id: 'light_dance', label: 'Light Dance' },
];

export function ActivityScreen() {
  const { user, profile } = useAuth();
  const { back } = useNav();
  const { toast } = useToast();
  const [log, setLog] = useState<DailyLog | null>(null);
  const [recent, setRecent] = useState<DailyLog[]>([]);
  const [monthLogs, setMonthLogs] = useState<DailyLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [workoutSheet, setWorkoutSheet] = useState<WorkoutSuggestion | null>(null);
  const [activeTab, setActiveTab] = useState<'today' | 'workouts' | 'learn'>('today');
  const [logSheet, setLogSheet] = useState<ActivityType | null>(null);

  // Today's sessions — source of truth for every number on this screen.
  const [sessions, setSessions] = useState<ActivitySession[]>([]);
  const [saving, setSaving] = useState(false);
  const sessionSubmissionIds = useRef(new Map<string, string>());

  // Log-sheet form state
  const [inputMode, setInputMode] = useState<'steps' | 'duration'>('steps');
  const [inputValue, setInputValue] = useState('');
  const [pace, setPace] = useState<Pace>('moderate');
  const [intensity, setIntensity] = useState<Intensity>('moderate');
  const [subtype, setSubtype] = useState('');
  const [speedKmh, setSpeedKmh] = useState('');
  const [distanceKm, setDistanceKm] = useState('');
  const [manualCal, setManualCal] = useState('');
  const [useManual, setUseManual] = useState(false);

  function getSessionSubmission(session: ReturnType<typeof buildSession>) {
    const key = JSON.stringify({ userId: user?.id, date: todayISO(), session });
    let id = sessionSubmissionIds.current.get(key);
    if (!id) {
      id = globalThis.crypto.randomUUID();
      sessionSubmissionIds.current.set(key, id);
    }
    return { key, id };
  }

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setLoadError(false);
    try {
      const me = new Date();
      const ms = addDays(me, -29);
      const [l, r, s, ml] = await Promise.all([
        fetchDailyLog(user.id),
        fetchRecentLogs(user.id, 7),
        fetchSessionsForDate(user.id, todayISO()),
        fetchLogsRange(user.id, isoDate(ms), isoDate(me)),
      ]);
      setLog(l);
      setRecent(r);
      setSessions(s);
      setMonthLogs(ml);
    } catch (e) {
      console.error('activity load error', e);
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    load();
  }, [load]);

  const totals = aggregateSessions(sessions);
  const activityMins = totals.otherMinutes;
  const strengthMins = totals.strengthMinutes;
  const steps = totals.steps;
  const calories = totals.calories;
  const walking = totals.walkingMinutes;
  const weight = profile?.weight_kg ?? null;

  const stepsGoal = TARGETS.steps;
  const strengthGoal = TARGETS.strength_minutes;
  const walkingMet = Math.max(pct(steps, stepsGoal), pct(walking, 30));
  const strengthMet = pct(strengthMins, strengthGoal);
  const movementComplete = walkingMet >= 100 || strengthMet >= 100;

  const streak = useMemo(() => {
    const today = todayISO();
    const todayEntry = {
      ...(log ?? {}),
      log_date: today,
      activity_minutes: activityMins,
      strength_minutes: strengthMins,
      walking_minutes: walking,
      steps,
    } as DailyLog;
    const merged = [todayEntry, ...recent.filter((l) => l.log_date !== today)];
    return consecutiveDayStreak(merged, (l) => totalActivityMinutes(l) > 0 || (l.steps ?? 0) > 0, { allowTodayPending: true });
  }, [log, recent, activityMins, strengthMins, walking, steps]);

  const walkingDays = recent.filter((l) => (l.steps ?? 0) > 0 || (l.walking_minutes ?? 0) > 0).length;
  const strengthDays = recent.filter((l) => (l.strength_minutes ?? 0) > 0).length;
  const activeDays = recent.filter((l) => totalActivityMinutes(l) > 0 || (l.steps ?? 0) > 0).length;
  const weekMinutes = recent.reduce((a, l) => a + totalActivityMinutes(l), 0);
  const monthMinutes = monthLogs.reduce((a, l) => a + totalActivityMinutes(l), 0);
  const longestStreak = useMemo(() => {
    let max = 0, cur = 0;
    for (const l of [...recent].sort((a, b) => a.log_date.localeCompare(b.log_date))) {
      if (totalActivityMinutes(l) > 0 || (l.steps ?? 0) > 0) { cur++; max = Math.max(max, cur); }
      else cur = 0;
    }
    return max;
  }, [recent]);

  const dailyTip = useMemo(() => dailyPick(ACTIVITY_TIPS, 'activity'), []);

  function openLogSheet(id: ActivityType) {
    setLogSheet(id);
    setInputMode(id === 'walking' ? 'steps' : 'duration');
    setInputValue(''); setPace('moderate'); setIntensity('moderate');
    setSubtype(''); setSpeedKmh(''); setDistanceKm('');
    setManualCal(''); setUseManual(false);
  }

  // Live calorie preview for the open form. Walking derives the paired value
  // (steps <-> minutes) so both stay synchronised before saving.
  const preview = useMemo(() => {
    const id = logSheet;
    const v = Number(inputValue);
    if (!id || !v || v <= 0) return null;
    const effIntensity: Intensity | Pace = id === 'walking'
      ? (inputMode === 'steps' ? pace : pace)
      : (id === 'cycling' && speedKmh && Number(speedKmh) > 0
          ? cyclingIntensityFromSpeed(Number(speedKmh))
          : intensity);
    if (id === 'walking') {
      const mins = inputMode === 'steps' ? stepsToMinutes(v, pace) : v;
      const estSteps = inputMode === 'steps' ? v : minutesToSteps(v, pace);
      const r = estimateCalories({ type: 'walking', intensity: walkingPaceToIntensity(pace), weightKg: weight, durationMinutes: mins });
      return { minutes: mins, estSteps, ...r, enteredIsSteps: inputMode === 'steps' };
    }
    const r = estimateCalories({ type: id, subtype: subtype || undefined, intensity: effIntensity as Intensity, weightKg: weight, durationMinutes: v });
    if (id === 'cycling') {
      const speed = speedKmh && Number(speedKmh) > 0 ? Number(speedKmh) : null;
      const dist = distanceKm && Number(distanceKm) > 0 ? Number(distanceKm) : (speed ? (speed * v) / 60 : null);
      return { ...r, avgSpeed: speed ?? (dist ? (dist / v) * 60 : null), distance: dist };
    }
    return r;
  }, [logSheet, inputValue, inputMode, pace, intensity, subtype, speedKmh, distanceKm, weight]);

  async function submitSession() {
    if (!user || !logSheet || saving) return;
    const v = Number(inputValue);
    if (!v || v <= 0) return;
    setSaving(true);
    try {
      const manual = useManual && Number(manualCal) > 0 ? Number(manualCal) : null;
      let session;
      if (logSheet === 'walking') {
        const mins = inputMode === 'steps' ? stepsToMinutes(v, pace) : v;
        const estSteps = inputMode === 'steps' ? v : minutesToSteps(v, pace);
        const r = estimateCalories({ type: 'walking', intensity: walkingPaceToIntensity(pace), weightKg: weight, durationMinutes: mins });
        session = buildSession({
          type: 'walking', intensity: pace, durationMinutes: mins,
          durationSource: inputMode === 'steps' ? 'estimated' : 'entered',
          steps: estSteps, stepsSource: inputMode === 'steps' ? 'entered' : 'estimated',
          weightKg: weight, manualCalories: manual, met: r.met, estimate: r.estimatedCalories, method: r.method,
        });
      } else {
        const effIntensity: Intensity = logSheet === 'cycling' && speedKmh && Number(speedKmh) > 0
          ? cyclingIntensityFromSpeed(Number(speedKmh))
          : intensity;
        const r = estimateCalories({ type: logSheet, subtype: subtype || undefined, intensity: effIntensity, weightKg: weight, durationMinutes: v });
        const speed = logSheet === 'cycling' && speedKmh && Number(speedKmh) > 0 ? Number(speedKmh) : null;
        const dist = distanceKm && Number(distanceKm) > 0 ? Number(distanceKm) : null;
        session = buildSession({
          type: logSheet, subtype: subtype || undefined, intensity: effIntensity,
          durationMinutes: v, distanceKm: dist, distanceSource: dist != null ? 'entered' : null,
          weightKg: weight, manualCalories: manual, met: r.met, estimate: r.estimatedCalories, method: r.method,
          ...(logSheet === 'cycling' && speed ? { calcInputs: { avgSpeedKmh: speed } } : {}),
        });
      }
      const submission = getSessionSubmission(session);
      const updated = await addSessionAndRecompute(user.id, session, todayISO(), submission.id);
      setSessions(await fetchSessionsForDate(user.id, todayISO()));
      if (updated) {
        setLog(updated);
        setRecent((prev) => [updated, ...prev.filter((l) => l.log_date !== todayISO())].slice(0, 7));
      }
      toast('Activity logged — summary updated', 'success');
      sessionSubmissionIds.current.delete(submission.key);
      setLogSheet(null);
    } catch (e) {
      console.error(e);
      toast('Could not save the activity — please try again', 'error');
    } finally {
      setSaving(false);
    }
  }

  async function removeSession(id: string) {
    if (!user) return;
    try {
      await deleteSession(id);
      const fresh = await fetchSessionsForDate(user.id, todayISO());
      setSessions(fresh);
      const updated = await recomputeDailyLog(user.id, todayISO());
      setLog(updated);
      if (updated) {
        setRecent((prev) => [updated, ...prev.filter((l) => l.log_date !== todayISO())].slice(0, 7));
      } else {
        setRecent((prev) => prev.filter((l) => l.log_date !== todayISO()));
      }
    } catch (e) {
      console.error('removeSession error', e);
      toast('Could not remove session — please try again', 'error');
    }
  }

  if (loading) return <div className="px-5 py-6 space-y-4"><div className="skeleton h-96 rounded-3xl" /></div>;
  if (loadError) {
    return (
      <div className="px-5 pt-6 pb-28 max-w-2xl mx-auto">
        <div className="flex items-center gap-3 mb-5">
          <button onClick={back} aria-label="Back" className="tap-target rounded-full p-2 hover:bg-[rgb(var(--bg-soft))] transition"><ArrowLeft size={22} /></button>
          <h1 className="font-display text-2xl font-semibold tracking-tight">Movement</h1>
        </div>
        <ErrorState onRetry={load} />
      </div>
    );
  }

  return (
    <div className="px-5 pt-6 pb-28 max-w-2xl mx-auto">
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-3">
          <button onClick={back} aria-label="Back" className="tap-target rounded-full p-2 hover:bg-[rgb(var(--bg-soft))] transition"><ArrowLeft size={22} /></button>
          <h1 className="font-display text-2xl font-semibold tracking-tight">Movement</h1>
        </div>
        {streak > 0 && (
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full" style={{ background: 'rgb(255 115 53 / 0.12)' }}>
            <Flame size={15} style={{ color: '#ff7335' }} />
            <span className="text-sm font-bold" style={{ color: '#ff7335' }}>{streak}</span>
          </div>
        )}
      </div>

      <div className="flex p-1 surface-2 rounded-2xl border border-soft gap-1 mb-5">
        {(['today', 'workouts', 'learn'] as const).map((t) => (
          <button key={t} onClick={() => setActiveTab(t)} aria-pressed={activeTab === t}
            className={cn('flex-1 tap-target rounded-xl px-3 py-2 text-sm font-semibold transition-all',
              activeTab === t ? 'gradient-bloom text-white shadow-soft' : 'text-soft')}>
            {t === 'today' ? 'Today' : t === 'workouts' ? 'Workouts' : 'Learn'}
          </button>
        ))}
      </div>

      {activeTab === 'today' && (
        <div className="space-y-4 animate-fade-up">
          {/* Activity rings — two independent goals */}
          <Card className="relative overflow-hidden">
            <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full blur-3xl opacity-15" style={{ background: '#ff7335' }} />
            <div className="flex items-center justify-center py-4 relative">
              <ActivityRings walking={walkingMet} strength={strengthMet} />
            </div>
            <div className="grid grid-cols-2 gap-2 mt-2">
              <RingLegend color="#4fc397" label="Walking" value={steps.toLocaleString()} unit=" steps" target={stepsGoal} met={walkingMet >= 100} />
              <RingLegend color="#7855e6" label="Strength" value={`${strengthMins}`} unit=" min" target={strengthGoal} met={strengthMet >= 100} />
            </div>
            <div className={cn('mt-3 pt-3 border-t border-soft text-center', movementComplete ? 'opacity-100' : 'opacity-60')}>
              <p className="text-sm font-semibold" style={{ color: movementComplete ? 'rgb(var(--success))' : 'rgb(var(--text-faint))' }}>
                {movementComplete ? 'Movement goal complete — well done' : 'Complete either walking or strength to hit your goal'}
              </p>
            </div>
          </Card>

          {/* Activity selector */}
          <Card>
            <p className="font-semibold text-sm mb-3">Log activity</p>
            <p className="text-xs text-soft mb-3">Choose an activity — calories are calculated automatically</p>
            <div className="grid grid-cols-4 gap-2">
              {ACTIVITIES.map((a) => (
                <button key={a.id} onClick={() => openLogSheet(a.id)}
                  className="flex flex-col items-center gap-1.5 p-2.5 rounded-2xl hover:bg-[rgb(var(--bg-soft))] active:scale-95 transition-all">
                  <div className="grid place-items-center h-11 w-11 rounded-2xl" style={{ background: `${a.color}22` }}>
                    <span className="text-xl">{a.emoji}</span>
                  </div>
                  <span className="text-[10px] font-semibold text-center leading-tight">{a.label}</span>
                </button>
              ))}
            </div>
          </Card>

          {/* Today's sessions — one record per logged activity */}
          {sessions.length > 0 && (
            <Card>
              <p className="font-semibold text-sm mb-3">Today's sessions</p>
              <div className="space-y-2">
                {sessions.map((s) => (
                  <div key={s.id} className="flex items-center gap-3 p-3 rounded-2xl bg-[rgb(var(--surface-2))]">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold capitalize">
                        {s.activity_type}{s.subtype ? ` · ${s.subtype.replace(/_/g, ' ')}` : ''}
                      </p>
                      <p className="text-xs text-faint truncate">
                        {Math.round(Number(s.duration_minutes))} min
                        {s.activity_type === 'walking' && (s.steps ?? 0) > 0 ? ` · ${s.steps.toLocaleString()} steps` : ''}
                        {s.steps_source === 'estimated' ? ' (est.)' : ''}
                        {' · '}
                        {s.calc_source === 'manual'
                          ? `${Math.round(Number(s.calories_manual ?? 0))} cal (manually entered)`
                          : `≈ ${Math.round(Number(s.calories_final ?? 0))} cal (estimated)`}
                      </p>
                    </div>
                    <button onClick={() => removeSession(s.id)} aria-label="Remove session" className="text-faint hover:text-[rgb(var(--warning))] transition shrink-0">
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))}
              </div>
              <p className="text-xs text-faint mt-2">Multiple sessions add up. Estimates show the “≈” mark; your manual values never change.</p>
            </Card>
          )}

          {/* Quick metrics */}
          <div className="grid grid-cols-3 gap-3">
            <Card className="p-3 text-center">
              <Footprints size={18} style={{ color: '#4fc397' }} className="mx-auto" />
              <p className="font-display text-lg font-bold mt-1">{steps.toLocaleString()}</p>
              <p className="text-[10px] text-faint">Steps</p>
            </Card>
            <Card className="p-3 text-center">
              <Flame size={18} style={{ color: '#ffb388' }} className="mx-auto" />
              <p className="font-display text-lg font-bold mt-1">{calories}</p>
              <p className="text-[10px] text-faint">Calories</p>
            </Card>
            <Card className="p-3 text-center">
              <Clock size={18} style={{ color: '#ff7335' }} className="mx-auto" />
              <p className="font-display text-lg font-bold mt-1">{activityMins + strengthMins + walking}</p>
              <p className="text-[10px] text-faint">Total min</p>
            </Card>
          </div>

          {/* Trends — redesigned */}
          <Card>
            <div className="flex items-center gap-2 mb-4">
              <TrendingUp size={18} style={{ color: '#ff7335' }} />
              <p className="font-semibold text-sm">Activity trends</p>
            </div>
            <div className="grid grid-cols-2 gap-3 mb-4">
              <MiniStat label="Walking days" value={`${walkingDays}`} sub="this week" />
              <MiniStat label="Strength sessions" value={`${strengthDays}`} sub="this week" />
              <MiniStat label="Active days" value={`${activeDays}/7`} sub="total" />
              <MiniStat label="Longest streak" value={`${longestStreak}d`} sub="consecutive" />
              <MiniStat label="Weekly min" value={`${weekMinutes}`} sub="total" />
              <MiniStat label="Monthly min" value={`${monthMinutes}`} sub="total" />
            </div>
            <div className="flex items-end justify-between gap-1 h-20">
              {recent.slice().reverse().map((l, i) => {
                const total = totalActivityMinutes(l);
                const lp = Math.min(100, (total / TARGETS.activity_minutes) * 100);
                const hit = total >= TARGETS.activity_minutes;
                return (
                  <div key={l.id || i} className="flex-1 flex flex-col items-center gap-1">
                    <div className="w-full h-full flex items-end">
                      <div className="w-full rounded-t-md transition-all duration-700" style={{ height: `${Math.max(4, lp)}%`, background: hit ? 'linear-gradient(180deg, #ff8f57, #ff7335)' : 'rgb(255 115 53 / 0.3)' }} />
                    </div>
                    <span className="text-[9px] text-faint">{dayLabel(l.log_date).slice(0, 1)}</span>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      )}

      {activeTab === 'workouts' && (
        <div className="space-y-4 animate-fade-up">
          <div className="grid grid-cols-2 gap-3">
            {WORKOUTS.map((w) => (
              <Card key={w.id} interactive onClick={() => setWorkoutSheet(w)} className="p-0 overflow-hidden">
                <div className="h-24 grid place-items-center" style={{ background: levelBg(w.level) }}>
                  <span className="text-4xl">{w.emoji}</span>
                </div>
                <div className="p-3.5">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full" style={{ background: levelColor(w.level) + '22', color: levelColor(w.level) }}>{w.level}</span>
                    <span className="text-[10px] text-faint">{w.duration}</span>
                  </div>
                  <p className="font-semibold text-sm">{w.title}</p>
                  <p className="text-xs text-soft mt-1 line-clamp-2">{w.desc}</p>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'learn' && (
        <div className="space-y-4 animate-fade-up">
          <Card className="bg-gradient-to-br from-[rgb(var(--surface))] to-[rgb(var(--surface-2))]">
            <div className="flex items-center gap-2 mb-3">
              <Sparkles size={16} style={{ color: 'rgb(var(--accent))' }} />
              <span className="text-xs font-semibold uppercase tracking-wide text-faint">Daily movement tip</span>
            </div>
            <div className="flex items-start gap-3">
              <span className="text-3xl">{dailyTip.emoji}</span>
              <div>
                <p className="font-display text-base font-semibold">{dailyTip.title}</p>
                <p className="text-sm text-soft mt-1">{dailyTip.body}</p>
              </div>
            </div>
          </Card>
          <Card>
            <div className="flex items-center gap-2 mb-3">
              <Heart size={18} style={{ color: '#ff7335' }} />
              <p className="font-semibold text-sm">Why movement helps PCOS</p>
            </div>
            <div className="space-y-2.5">
              {ACTIVITY_TIPS.map((t) => (
                <div key={t.id} className="flex items-start gap-2.5">
                  <span className="text-lg shrink-0">{t.emoji}</span>
                  <div>
                    <p className="text-sm font-semibold">{t.title}</p>
                    <p className="text-xs text-soft mt-0.5">{t.body}</p>
                  </div>
                </div>
              ))}
            </div>
          </Card>
          <p className="text-xs text-faint text-center px-4">Bloom celebrates consistency, never comparison. Your movement is yours alone.</p>
        </div>
      )}

      {logSheet && (
        <Sheet open onClose={() => setLogSheet(null)} title={`${ACTIVITIES.find((a) => a.id === logSheet)!.emoji} ${ACTIVITIES.find((a) => a.id === logSheet)!.label}`}>
          <ActivityLogForm
            activityId={logSheet}
            inputMode={inputMode}
            setInputMode={setInputMode}
            inputValue={inputValue}
            setInputValue={setInputValue}
            pace={pace} setPace={setPace}
            intensity={intensity} setIntensity={setIntensity}
            subtype={subtype} setSubtype={setSubtype}
            speedKmh={speedKmh} setSpeedKmh={setSpeedKmh}
            distanceKm={distanceKm} setDistanceKm={setDistanceKm}
            manualCal={manualCal} setManualCal={setManualCal}
            useManual={useManual} setUseManual={setUseManual}
            preview={preview}
            weight={weight}
            saving={saving}
            onSubmit={submitSession}
          />
        </Sheet>
      )}

      {workoutSheet && <WorkoutSheet workout={workoutSheet} onClose={() => setWorkoutSheet(null)} weight={weight} onLogged={async (type, subtype, intensity, mins) => {
        if (!user) return;
        try {
          const r = estimateCalories({ type, subtype, intensity, weightKg: weight, durationMinutes: mins });
          const session = buildSession({ type, subtype, intensity, durationMinutes: mins, weightKg: weight, met: r.met, estimate: r.estimatedCalories, method: r.method });
          const submission = getSessionSubmission(session);
          const updated = await addSessionAndRecompute(user.id, session, todayISO(), submission.id);
          setSessions(await fetchSessionsForDate(user.id, todayISO()));
          if (updated) {
            setLog(updated);
            setRecent((prev) => [updated, ...prev.filter((l) => l.log_date !== todayISO())].slice(0, 7));
          }
          toast('Workout logged — summary updated', 'success');
          sessionSubmissionIds.current.delete(submission.key);
          setWorkoutSheet(null);
        } catch (e) {
          console.error(e);
          toast('Could not save the workout — please try again', 'error');
        }
      }} />}
    </div>
  );
}

function ActivityRings({ walking, strength }: { walking: number; strength: number }) {
  const size = 180;
  const cx = size / 2;
  const rings = [
    { r: 68, p: walking, color: '#4fc397', track: 'rgb(79 195 151 / 0.15)' },
    { r: 44, p: strength, color: '#7855e6', track: 'rgb(120 85 230 / 0.15)' },
  ];
  return (
    <svg width={size} height={size} className="-rotate-90">
      {rings.map((ring, i) => {
        const circ = 2 * Math.PI * ring.r;
        const offset = circ - (Math.min(100, ring.p) / 100) * circ;
        return (
          <g key={i}>
            <circle cx={cx} cy={cx} r={ring.r} fill="none" stroke={ring.track} strokeWidth={12} />
            <circle cx={cx} cy={cx} r={ring.r} fill="none" stroke={ring.color} strokeWidth={12} strokeLinecap="round"
              strokeDasharray={circ} strokeDashoffset={offset}
              style={{ transition: 'stroke-dashoffset 1s cubic-bezier(0.22,1,0.36,1)' }} />
          </g>
        );
      })}
    </svg>
  );
}

function RingLegend({ color, label, value, unit, target, met }: { color: string; label: string; value: string; unit: string; target: number; met: boolean }) {
  return (
    <div className="text-center">
      <div className="flex items-center justify-center gap-1 mb-0.5">
        <span className="h-2 w-2 rounded-full" style={{ background: color }} />
        <span className="text-[11px] text-faint font-semibold">{label}</span>
        {met && <Check size={12} style={{ color: 'rgb(var(--success))' }} />}
      </div>
      <p className="font-display text-lg font-bold">{value}<span className="text-xs text-faint ml-0.5">{unit}</span></p>
      <p className="text-[10px] text-faint">of {target.toLocaleString()}{unit}</p>
    </div>
  );
}

function MiniStat({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="rounded-2xl bg-[rgb(var(--surface-2))] p-3.5">
      <p className="text-xs text-faint font-semibold uppercase tracking-wide">{label}</p>
      <p className="font-display text-xl font-bold mt-1">{value}</p>
      <p className="text-[11px] text-faint mt-0.5">{sub}</p>
    </div>
  );
}

function levelColor(l: string): string {
  return { gentle: '#4fc397', moderate: '#ff7335', energetic: '#ff619c' }[l] || '#ff7335';
}
function levelBg(l: string): string {
  const c = levelColor(l);
  return `linear-gradient(135deg, ${c}30, ${c}10)`;
}

function WorkoutSheet({ workout, onClose, weight, onLogged }: {
  workout: WorkoutSuggestion;
  onClose: () => void;
  weight: number | null;
  onLogged: (type: ActivityType, subtype: string | undefined, intensity: Intensity, mins: number) => void;
}) {
  const mins = parseInt(workout.duration) || 15;
  const isStrength = workout.id.includes('strength');
  const isYoga = workout.id.includes('yoga') || workout.id.includes('stretch');
  const isDance = workout.id.includes('dance');
  const type: ActivityType = workout.id.includes('walk') ? 'walking' : isStrength ? 'strength' : isYoga ? 'yoga' : isDance ? 'dance' : 'walking';
  const subtype = isStrength ? 'general' : isYoga ? 'general' : isDance ? 'general' : undefined;
  const intensity: Intensity = workout.level === 'gentle' ? 'light' : workout.level === 'energetic' ? 'vigorous' : 'moderate';
  const r = estimateCalories({ type, subtype, intensity, weightKg: weight, durationMinutes: mins });
  return (
    <Sheet open onClose={onClose} title={workout.title}>
      <div className="text-center mb-4">
        <div className="text-5xl mb-2">{workout.emoji}</div>
        <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full" style={{ background: levelColor(workout.level) + '22', color: levelColor(workout.level) }}>{workout.level}</span>
        <p className="text-sm text-soft mt-2">{workout.desc}</p>
        <p className="text-xs text-faint mt-1">{workout.duration}</p>
      </div>
      <div className="space-y-2 mb-5">
        {workout.steps.map((s, i) => (
          <div key={i} className="flex items-start gap-3 p-3 rounded-2xl bg-[rgb(var(--surface-2))]">
            <div className="grid place-items-center h-6 w-6 rounded-full gradient-bloom text-white text-xs font-bold shrink-0">{i + 1}</div>
            <p className="text-sm">{s}</p>
          </div>
        ))}
      </div>
      <div className="rounded-2xl bg-[rgb(var(--surface-2))] p-3 text-center mb-4">
        <p className="text-xs text-faint">Estimated calories burned</p>
        <p className="font-display text-2xl font-bold mt-1" style={{ color: '#ff7335' }}>{r.estimatedCalories} cal</p>
        <p className="text-[10px] text-faint mt-1">Based on {mins} min at {intensity} intensity{weight ? ` and your latest weight (${weight}kg)` : ''}</p>
      </div>
      <Button fullWidth onClick={() => onLogged(type, subtype, intensity, mins)}><ActivityIcon size={18} /> Log {mins} minutes</Button>
    </Sheet>
  );
}

// ---------- Activity log form (shared across all activity types) ----------
interface FormProps {
  activityId: ActivityType;
  inputMode: 'steps' | 'duration';
  setInputMode: (m: 'steps' | 'duration') => void;
  inputValue: string;
  setInputValue: (v: string) => void;
  pace: Pace; setPace: (p: Pace) => void;
  intensity: Intensity; setIntensity: (i: Intensity) => void;
  subtype: string; setSubtype: (s: string) => void;
  speedKmh: string; setSpeedKmh: (s: string) => void;
  distanceKm: string; setDistanceKm: (s: string) => void;
  manualCal: string; setManualCal: (s: string) => void;
  useManual: boolean; setUseManual: (b: boolean) => void;
  preview: { estimatedCalories: number; met: number | null; method: string; minutes?: number; estSteps?: number; enteredIsSteps?: boolean; avgSpeed?: number | null; distance?: number | null } | null;
  weight: number | null;
  saving: boolean;
  onSubmit: () => void;
}

function ActivityLogForm(p: FormProps) {
  const id = p.activityId;
  const needsSubtype = id === 'strength' || id === 'swimming' || id === 'yoga' || id === 'dance';
  const needsIntensity = id !== 'walking';
  const subOptions =
    id === 'strength' ? STRENGTH_TYPES :
    id === 'swimming' ? SWIM_STYLES :
    id === 'yoga' ? YOGA_STYLES :
    id === 'dance' ? DANCE_TYPES : [];
  const hasInput = Number(p.inputValue) > 0;
  const showPreview = p.preview && p.preview.method === 'met_compendium';

  return (
    <div className="space-y-4 py-2">
      {id === 'walking' && (
        <>
          <div className="flex p-1 surface-2 rounded-2xl border border-soft gap-1">
            <button onClick={() => p.setInputMode('steps')} className={cn('flex-1 rounded-xl py-2 text-sm font-semibold transition', p.inputMode === 'steps' ? 'gradient-bloom text-white' : 'text-soft')}>Steps</button>
            <button onClick={() => p.setInputMode('duration')} className={cn('flex-1 rounded-xl py-2 text-sm font-semibold transition', p.inputMode === 'duration' ? 'gradient-bloom text-white' : 'text-soft')}>Minutes</button>
          </div>
          <div>
            <p className="text-sm font-semibold mb-2">Walking pace</p>
            <div className="grid grid-cols-3 gap-2">
              {PACES.map((pa) => (
                <button key={pa} onClick={() => p.setPace(pa)} aria-pressed={p.pace === pa}
                  className={cn('chip capitalize text-center py-2.5', p.pace === pa && 'ring-2 ring-[rgb(var(--primary))]')}>{pa}</button>
              ))}
            </div>
          </div>
        </>
      )}

      {needsSubtype && (
        <div>
          <p className="text-sm font-semibold mb-2">
            {id === 'strength' ? 'Training type' : id === 'swimming' ? 'Swimming style' : id === 'yoga' ? 'Yoga style' : 'Dance type'}
          </p>
          <div className="flex flex-wrap gap-2">
            {subOptions.map((s) => (
              <button key={s.id} onClick={() => p.setSubtype(s.id)} aria-pressed={p.subtype === s.id}
                className={cn('chip text-xs', p.subtype === s.id && 'ring-2 ring-[rgb(var(--primary))]')}>{s.label}</button>
            ))}
          </div>
          {!p.subtype && <p className="text-xs text-faint mt-1.5">Choose one for a better calorie estimate.</p>}
        </div>
      )}

      {needsIntensity && (
        <div>
          <p className="text-sm font-semibold mb-2">{id === 'cycling' ? 'Cycling pace' : 'Intensity'}</p>
          <div className="grid grid-cols-3 gap-2">
            {INTENSITIES.map((it) => (
              <button key={it} onClick={() => p.setIntensity(it)} aria-pressed={p.intensity === it}
                className={cn('chip capitalize text-center py-2.5', p.intensity === it && 'ring-2 ring-[rgb(var(--primary))]')}>{it}</button>
            ))}
          </div>
        </div>
      )}

      {id === 'cycling' && (
        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="text-sm font-semibold">Actual speed (km/h, optional)</span>
            <input className="input mt-1.5" type="number" inputMode="decimal" placeholder="e.g. 18" value={p.speedKmh} onChange={(e) => p.setSpeedKmh(e.target.value)} />
          </label>
          <label className="block">
            <span className="text-sm font-semibold">Distance (km, optional)</span>
            <input className="input mt-1.5" type="number" inputMode="decimal" placeholder="e.g. 6.5" value={p.distanceKm} onChange={(e) => p.setDistanceKm(e.target.value)} />
          </label>
        </div>
      )}
      {id === 'swimming' && (
        <label className="block">
          <span className="text-sm font-semibold">Distance (optional)</span>
          <input className="input mt-1.5" type="number" inputMode="decimal" placeholder="Lengths or km you swam" value={p.distanceKm} onChange={(e) => p.setDistanceKm(e.target.value)} />
        </label>
      )}

      <label className="block">
        <span className="text-sm font-semibold">
          {id === 'walking' ? (p.inputMode === 'steps' ? 'Number of steps' : 'Duration in minutes') : 'Duration in minutes'}
        </span>
        <input className="input mt-1.5 text-center font-display text-xl font-bold" type="number" inputMode="numeric" placeholder="0" value={p.inputValue} onChange={(e) => p.setInputValue(e.target.value)} autoFocus />
      </label>

      {p.preview && p.preview.enteredIsSteps !== undefined && (
        <div className="rounded-2xl bg-[rgb(var(--surface-2))] p-3 text-center text-xs text-soft">
          {p.preview.enteredIsSteps
            ? <>≈ <strong>{p.preview.minutes}</strong> minutes of walking at {p.pace} pace</>
            : <>≈ <strong>{(p.preview.estSteps ?? 0).toLocaleString()}</strong> steps at {p.pace} pace</>}
          <span className="text-faint"> (estimated)</span>
        </div>
      )}

      {showPreview ? (
        <div className="rounded-2xl bg-[rgb(var(--surface-2))] p-3 text-center">
          <p className="text-xs text-faint">Estimated calories burned</p>
          <p className="font-display text-2xl font-bold mt-1" style={{ color: '#ff7335' }}>{p.preview!.estimatedCalories} cal</p>
          <p className="text-[10px] text-faint mt-1">
            MET {p.preview!.met} · {p.weight ? `${p.weight}kg body weight` : 'default 65kg weight'} · {p.preview!.method === 'met_compendium' ? 'activity-compendium estimate' : ''}
          </p>
        </div>
      ) : hasInput ? (
        <div className="rounded-2xl bg-[rgb(var(--surface-2))] p-3 text-center text-xs text-soft">
          Add a few more details above for an estimated calorie value — we won’t guess.
        </div>
      ) : null}

      {/* Manual override */}
      <div className="rounded-2xl border border-soft p-3">
        <button onClick={() => p.setUseManual(!p.useManual)} aria-pressed={p.useManual} className="flex items-center gap-2 text-sm font-semibold">
          <span className={cn('grid place-items-center h-5 w-5 rounded-md border', p.useManual ? 'gradient-bloom text-white border-transparent' : 'border-[rgb(var(--border))]')}>
            {p.useManual && <Check size={12} />}
          </span>
          Enter calories manually
        </button>
        {p.useManual && (
          <label className="block mt-3">
            <span className="text-sm font-semibold">Your calorie value</span>
            <input className="input mt-1.5" type="number" inputMode="numeric" placeholder="e.g. 180" value={p.manualCal} onChange={(e) => p.setManualCal(e.target.value)} />
            <span className="text-xs text-faint mt-1 block">Used everywhere instead of the estimate. You can edit it later.</span>
          </label>
        )}
      </div>

      <Button fullWidth onClick={p.onSubmit} disabled={!hasInput || p.saving || (p.useManual && (!p.manualCal || Number(p.manualCal) <= 0))}>
        <Plus size={18} /> {p.saving ? 'Saving…' : 'Log activity'}
      </Button>
    </div>
  );
}
