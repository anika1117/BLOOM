import { useEffect, useMemo, useState, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useNav } from '@/context/NavContext';
import { useToast } from '@/components/ui/Toast';
import {
  fetchWeightHistory, logWeight, updateProfile,
  fetchDailyLog, upsertDailyLog,
  fetchCalorieEntries, addCalorieEntry, deleteCalorieEntry,
} from '@/lib/api';
import type { WeightEntry, DailyLog, CalorieEntry } from '@/lib/types';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Sheet } from '@/components/ui/Sheet';
import { Segmented } from '@/components/ui/Controls';
import { EmptyState, ErrorState } from '@/components/ui/Feedback';
import { ProgressRing } from '@/components/ui/ProgressRing';
import {
  ArrowLeft, Plus, TrendingUp, TrendingDown, Minus, Scale, Target,
  History, Sparkles, HeartPulse, Flame, Utensils, Trash2, Calendar,
  Info, Zap, Activity,
} from 'lucide-react';
import {
  todayISO, shortDate, daysBetween,
  fibreGoalFor, proteinGoalFor, movementGoalFor, calculateBMI, bmiCategory,
  calorieTargetFor, burnTargetFor, deficitTargetFor, currentDeficit,
  energyRecommendationFor, dailyPick,
} from '@/lib/utils';
import { WEIGHT_TIPS } from '@/lib/moduleData';
import { cn } from '@/lib/cn';

type Tab = 'today' | 'progress' | 'trends' | 'learn';
type TimelineRange = 'weekly' | 'monthly' | 'yearly';

const MEAL_PRESETS = [
  { label: 'Breakfast', calories: 350 },
  { label: 'Lunch', calories: 500 },
  { label: 'Dinner', calories: 600 },
  { label: 'Snack', calories: 150 },
];

const QUICK_CALORIES = [100, 250, 500];

export function WeightScreen() {
  const { user, profile, refreshProfile } = useAuth();
  const { back } = useNav();
  const { toast } = useToast();
  const [tab, setTab] = useState<Tab>('today');
  const [history, setHistory] = useState<WeightEntry[]>([]);
  const [todayLog, setTodayLog] = useState<DailyLog | null>(null);
  const [calorieEntries, setCalorieEntries] = useState<CalorieEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [savingWeight, setSavingWeight] = useState(false);
  const [logSheet, setLogSheet] = useState(false);
  const [calorieSheet, setCalorieSheet] = useState(false);
  const [newWeight, setNewWeight] = useState('');
  const [weightDate, setWeightDate] = useState(todayISO());
  const [weightNotes, setWeightNotes] = useState('');
  const [customLabel, setCustomLabel] = useState('');
  const [customCalories, setCustomCalories] = useState('');

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setLoadError(false);
    try {
      const [wh, dl, ce] = await Promise.all([
        fetchWeightHistory(user.id),
        fetchDailyLog(user.id),
        fetchCalorieEntries(user.id),
      ]);
      setHistory(wh);
      setTodayLog(dl);
      setCalorieEntries(ce);
    } catch (e) {
      console.error('weight load error', e);
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    load();
  }, [load]);

  const currentWeight = history[0]?.weight_kg ?? profile?.weight_kg ?? null;
  const startingWeight = profile?.starting_weight_kg ?? profile?.weight_kg ?? null;
  const goalWeight = profile?.goal_weight_kg ?? null;
  const weightDiff = currentWeight && startingWeight ? +(currentWeight - startingWeight).toFixed(1) : null;
  const goalDiff = currentWeight && goalWeight ? +(currentWeight - goalWeight).toFixed(1) : null;

  const calorieTarget = calorieTargetFor(currentWeight);
  const burnTarget = burnTargetFor(currentWeight);
  const deficitTarget = deficitTargetFor(currentWeight);
  const caloriesConsumed = todayLog?.calories_consumed ?? 0;
  const caloriesBurned = todayLog?.calories_burned ?? 0;
  const remainingCalories = Math.max(0, calorieTarget - caloriesConsumed);
  const caloriePct = calorieTarget > 0 ? Math.min(100, (caloriesConsumed / calorieTarget) * 100) : 0;
  const actualDeficit = currentDeficit(caloriesConsumed, calorieTarget, caloriesBurned);
  const remainingDeficit = Math.max(0, deficitTarget - actualDeficit);

  const fibreGoal = fibreGoalFor(currentWeight);
  const proteinGoal = proteinGoalFor(currentWeight);
  const moveGoal = movementGoalFor(profile?.activity_level);
  const bmi = currentWeight && profile?.height_cm ? calculateBMI(currentWeight, profile.height_cm) : 0;
  const bmiInfo = bmi > 0 ? bmiCategory(bmi) : null;

  const todayTip = useMemo(() => dailyPick(WEIGHT_TIPS, 'weight'), []);

  // Weekly check-in prompt
  const needsCheckIn = useMemo(() => {
    if (history.length === 0) return false;
    const lastEntry = history[0];
    const days = daysBetween(lastEntry.log_date, todayISO());
    return days >= 7;
  }, [history]);

  // Progress calculations
  const weeklyChange = useMemo(() => {
    if (history.length < 2) return null;
    const today = history[0];
    const weekAgo = history.find((h) => daysBetween(h.log_date, today.log_date) >= 7);
    if (weekAgo) return +(today.weight_kg - weekAgo.weight_kg).toFixed(1);
    return null;
  }, [history]);

  const monthlyChange = useMemo(() => {
    if (history.length < 2) return null;
    const today = history[0];
    const monthAgo = history.find((h) => daysBetween(h.log_date, today.log_date) >= 30);
    if (monthAgo) return +(today.weight_kg - monthAgo.weight_kg).toFixed(1);
    return null;
  }, [history]);

  const yearlyChange = useMemo(() => {
    if (history.length < 2) return null;
    const today = history[0];
    const yearAgo = history.find((h) => daysBetween(h.log_date, today.log_date) >= 365);
    if (yearAgo) return +(today.weight_kg - yearAgo.weight_kg).toFixed(1);
    return null;
  }, [history]);

  async function saveWeight() {
    if (!user || !newWeight || savingWeight) return;
    const w = Number(newWeight);
    if (w <= 0 || w > 300) return;
    setSavingWeight(true);
    try {
    await logWeight(user.id, w, weightDate, weightNotes || undefined);
    setHistory(await fetchWeightHistory(user.id));
    const updates: Record<string, unknown> = {
      weight_kg: w,
      protein_goal_g: proteinGoalFor(w),
      // fibre_goal_g removed (not a column on profiles)
    };
    if (!profile?.starting_weight_kg && history.length === 0) {
      updates.starting_weight_kg = w;
    }
    await updateProfile(user.id, updates);
    await refreshProfile();
    setNewWeight('');
    setWeightNotes('');
    setWeightDate(todayISO());
    setLogSheet(false);
    toast('Weight logged. Your nutrition goals have been updated based on your latest weight.', 'success');
    } catch (e) {
      console.error('saveWeight error', e);
      toast('Could not save weight — please try again', 'error');
    } finally {
      setSavingWeight(false);
    }
  }

  async function addCalories(label: string, calories: number): Promise<boolean> {
    if (!user) return false;
    let entrySaved = false;
    try {
      const savedEntry = await addCalorieEntry(user.id, label, calories);
      if (!savedEntry) throw new Error('The calorie entry was not returned after saving.');
      entrySaved = true;
      const entries = await fetchCalorieEntries(user.id);
      setCalorieEntries(entries);
      const newTotal = entries.reduce((a, e) => a + e.calories, 0);
      const updated = await upsertDailyLog(user.id, todayISO(), { calories_consumed: newTotal });
      setTodayLog(updated);
      if (newTotal >= calorieTarget && caloriesConsumed < calorieTarget) {
        toast('Great job! You have reached today calorie target.', 'success');
      } else if (newTotal > calorieTarget) {
        toast('You are slightly over today target — no guilt, just awareness. Tomorrow is a fresh start.', 'info');
      } else {
        toast(`${calories} kcal added. ${calorieTarget - newTotal} kcal remaining.`, 'info');
      }
      return true;
    } catch (e) {
      console.error('addCalories error', e);
      toast(entrySaved
        ? 'Food was logged, but the daily total could not refresh. Refresh before adding it again.'
        : 'Could not log calories — please try again', 'error');
      return entrySaved;
    }
  }

  async function removeCalorieEntry(id: string) {
    if (!user) return;
    let entryRemoved = false;
    try {
      await deleteCalorieEntry(id);
      entryRemoved = true;
      setCalorieEntries((current) => current.filter((entry) => entry.id !== id));
      const entries = await fetchCalorieEntries(user.id);
      setCalorieEntries(entries);
      const newTotal = entries.reduce((a, e) => a + e.calories, 0);
      const updated = await upsertDailyLog(user.id, todayISO(), { calories_consumed: newTotal });
      setTodayLog(updated);
    } catch (e) {
      console.error('removeCalorieEntry error', e);
      toast(entryRemoved
        ? 'Entry was removed, but the daily total could not refresh. Refresh the screen to sync it.'
        : 'Could not remove entry — please try again', 'error');
    }
  }

  async function addCustomCalories() {
    const cal = Number(customCalories);
    const label = customLabel.trim() || 'Custom';
    if (!cal || cal <= 0) return;
    const saved = await addCalories(label, cal);
    if (!saved) return;
    setCustomLabel('');
    setCustomCalories('');
    setCalorieSheet(false);
  }

  if (loading) {
    return <div className="px-5 py-6 space-y-4"><div className="skeleton h-48 rounded-3xl" /></div>;
  }

  const trend = weeklyChange === null ? null : weeklyChange < 0 ? 'down' : weeklyChange > 0 ? 'up' : 'flat';
  if (loadError) {
    return (
      <div className="px-5 pt-6 pb-28 max-w-2xl mx-auto">
        <div className="flex items-center gap-3 mb-5">
          <button onClick={back} aria-label="Back" className="tap-target rounded-full p-2 hover:bg-[rgb(var(--bg-soft))] transition"><ArrowLeft size={22} /></button>
          <h1 className="font-display text-2xl font-semibold tracking-tight">Weight</h1>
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
          <h1 className="font-display text-2xl font-semibold tracking-tight">Weight</h1>
        </div>
        <Button size="md" onClick={() => setLogSheet(true)}><Plus size={16} /> Log</Button>
      </div>

      {/* Weekly check-in prompt */}
      {needsCheckIn && tab === 'today' && (
        <Card className="mb-4 border" style={{ borderColor: 'rgb(var(--accent) / 0.3)' }}>
          <div className="flex items-start gap-3">
            <div className="grid place-items-center h-10 w-10 rounded-2xl shrink-0" style={{ background: 'rgb(var(--accent) / 0.15)' }}>
              <Calendar size={20} style={{ color: 'rgb(var(--accent))' }} />
            </div>
            <div className="flex-1">
              <p className="font-semibold text-sm">Weekly check-in</p>
              <p className="text-sm text-soft mt-0.5">It has been one week since your last update. Would you like to log your current weight?</p>
              <Button className="mt-3" onClick={() => setLogSheet(true)}><Plus size={14} /> Log weight</Button>
            </div>
          </div>
        </Card>
      )}

      {/* Tab selector */}
      <div className="flex p-1 surface-2 rounded-2xl border border-soft gap-1 mb-5">
        {(['today', 'progress', 'trends', 'learn'] as Tab[]).map((t) => (
          <button key={t} onClick={() => setTab(t)} aria-pressed={tab === t}
            className={cn('flex-1 tap-target rounded-xl px-2 py-2 text-sm font-semibold transition-all capitalize',
              tab === t ? 'gradient-bloom text-white shadow-soft' : 'text-soft')}>
            {t}
          </button>
        ))}
      </div>

      {tab === 'today' && (
        <TodayTab
          currentWeight={currentWeight}
          goalWeight={goalWeight}
          goalDiff={goalDiff}
          trend={trend}
          weeklyChange={weeklyChange}
          calorieTarget={calorieTarget}
          caloriesConsumed={caloriesConsumed}
          remainingCalories={remainingCalories}
          caloriePct={caloriePct}
          burnTarget={burnTarget}
          caloriesBurned={caloriesBurned}
          deficitTarget={deficitTarget}
          actualDeficit={actualDeficit}
          remainingDeficit={remainingDeficit}
          proteinGoal={proteinGoal}
          fibreGoal={fibreGoal}
          moveGoal={moveGoal}
          energyRec={energyRecommendationFor(currentWeight, profile?.activity_level)}
          calorieEntries={calorieEntries}
          onAddCalories={addCalories}
          onRemoveCalorie={removeCalorieEntry}
          onOpenCalorieSheet={() => setCalorieSheet(true)}
          todayTip={todayTip}
        />
      )}

      {tab === 'progress' && (
        <ProgressTab
          currentWeight={currentWeight}
          startingWeight={startingWeight}
          goalWeight={goalWeight}
          weightDiff={weightDiff}
          goalDiff={goalDiff}
          weeklyChange={weeklyChange}
          monthlyChange={monthlyChange}
          yearlyChange={yearlyChange}
          bmi={bmi}
          bmiInfo={bmiInfo}
          heightCm={profile?.height_cm}
          history={history}
        />
      )}

      {tab === 'trends' && <TrendsTab history={history} goalWeight={goalWeight} />}

      {tab === 'learn' && <LearnTab />}

      {/* Log weight sheet */}
      {logSheet && (
        <Sheet open onClose={() => setLogSheet(false)} title="Log weight">
          <div className="space-y-4">
            <label className="block">
              <span className="text-sm font-semibold">Weight (kg)</span>
              <input className="input mt-1.5 text-center font-display text-xl font-bold" type="number" inputMode="decimal" placeholder="e.g. 65.5" value={newWeight} onChange={(e) => setNewWeight(e.target.value)} autoFocus />
            </label>
            <label className="block">
              <span className="text-sm font-semibold">Date</span>
              <input className="input mt-1.5" type="date" value={weightDate} onChange={(e) => setWeightDate(e.target.value)} max={todayISO()} />
            </label>
            <label className="block">
              <span className="text-sm font-semibold">Notes (optional)</span>
              <input className="input mt-1.5" type="text" placeholder="e.g. Felt energetic, Period week" value={weightNotes} onChange={(e) => setWeightNotes(e.target.value)} />
            </label>
            <Button fullWidth onClick={saveWeight} disabled={!newWeight || Number(newWeight) <= 0 || savingWeight}>{savingWeight ? 'Saving…' : 'Save weight'}</Button>
            <p className="text-xs text-faint text-center">Your protein, fibre, calorie and movement goals will update automatically.</p>
          </div>
        </Sheet>
      )}

      {/* Add calorie sheet */}
      {calorieSheet && (
        <Sheet open onClose={() => setCalorieSheet(false)} title="Log calories">
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-2">
              {MEAL_PRESETS.map((m) => (
                <button key={m.label} onClick={() => addCalories(m.label, m.calories)} className="chip flex items-center justify-between" aria-pressed={false}>
                  <span className="flex items-center gap-1.5"><Utensils size={14} /> {m.label}</span>
                  <span className="text-xs text-faint">{m.calories}</span>
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              {QUICK_CALORIES.map((c) => (
                <button key={c} onClick={() => addCalories('Quick add', c)} className="chip flex-1 text-center">+{c}</button>
              ))}
            </div>
            <div className="pt-2 border-t border-soft">
              <p className="text-sm font-semibold mb-2">Custom entry</p>
              <div className="space-y-2">
                <input className="input" type="text" placeholder="Label (e.g. Coffee with milk)" value={customLabel} onChange={(e) => setCustomLabel(e.target.value)} />
                <input className="input" type="number" inputMode="numeric" placeholder="Calories" value={customCalories} onChange={(e) => setCustomCalories(e.target.value)} />
                <Button fullWidth onClick={addCustomCalories} disabled={!customCalories || Number(customCalories) <= 0}><Plus size={16} /> Add calories</Button>
              </div>
            </div>
          </div>
        </Sheet>
      )}
    </div>
  );
}

// ============ TODAY TAB ============
function TodayTab(props: {
  currentWeight: number | null;
  goalWeight: number | null;
  goalDiff: number | null;
  trend: 'up' | 'down' | 'flat' | null;
  weeklyChange: number | null;
  calorieTarget: number;
  caloriesConsumed: number;
  remainingCalories: number;
  caloriePct: number;
  burnTarget: number;
  caloriesBurned: number;
  deficitTarget: number;
  actualDeficit: number;
  remainingDeficit: number;
  proteinGoal: number;
  fibreGoal: number;
  moveGoal: number;
  energyRec: string;
  calorieEntries: CalorieEntry[];
  onAddCalories: (label: string, calories: number) => void;
  onRemoveCalorie: (id: string) => void;
  onOpenCalorieSheet: () => void;
  todayTip: { id: string; title: string; body: string; emoji: string };
}) {
  const calorieGoalReached = props.caloriesConsumed >= props.calorieTarget && props.calorieTarget > 0;

  return (
    <div className="space-y-4 animate-fade-up">
      {/* Current weight hero */}
      <Card className="relative overflow-hidden">
        <div className="absolute -right-8 -top-8 h-36 w-36 rounded-full blur-3xl opacity-15" style={{ background: 'rgb(var(--primary))' }} />
        <div className="relative flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Scale size={18} style={{ color: 'rgb(var(--primary))' }} />
              <span className="text-xs font-semibold uppercase tracking-wide text-faint">Current weight</span>
            </div>
            <p className="font-display text-4xl font-bold">{props.currentWeight ? `${props.currentWeight}kg` : '—'}</p>
            {props.trend && (
              <div className="flex items-center gap-1.5 mt-2">
                <span className="flex items-center gap-1 text-sm font-semibold" style={{ color: props.trend === 'down' ? 'rgb(var(--success))' : props.trend === 'up' ? 'rgb(var(--warning))' : 'rgb(var(--text-faint))' }}>
                  {props.trend === 'down' ? <TrendingDown size={14} /> : props.trend === 'up' ? <TrendingUp size={14} /> : <Minus size={14} />}
                  {props.weeklyChange !== null ? `${Math.abs(props.weeklyChange)}kg this week` : ''}
                </span>
              </div>
            )}
          </div>
          {props.goalWeight && (
            <div className="text-center">
              <div className="flex items-center gap-1.5 mb-1 justify-end">
                <Target size={16} style={{ color: 'rgb(var(--accent))' }} />
                <span className="text-xs font-semibold uppercase tracking-wide text-faint">Goal</span>
              </div>
              <p className="font-display text-2xl font-bold">{props.goalWeight}kg</p>
              {props.goalDiff !== null && <p className="text-xs text-soft mt-1">{props.goalDiff > 0 ? `${props.goalDiff}kg to go` : props.goalDiff < 0 ? `${Math.abs(props.goalDiff)}kg beyond` : 'At goal'}</p>}
            </div>
          )}
        </div>
      </Card>

      {/* Daily calorie target */}
      {props.calorieTarget > 0 && (
        <Card className="relative overflow-hidden">
          <div className="absolute -left-8 -top-8 h-32 w-32 rounded-full blur-3xl opacity-10" style={{ background: '#ff8c69' }} />
          <div className="relative flex items-center gap-5">
            <ProgressRing progress={props.caloriePct} size={88} stroke={8} color="#ff8c69">
              <span className="font-display text-xl font-bold">{Math.round(props.caloriePct)}%</span>
              <span className="text-[9px] text-faint uppercase">done</span>
            </ProgressRing>
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <Flame size={16} style={{ color: '#ff8c69' }} />
                <span className="text-xs font-semibold uppercase tracking-wide text-faint">Today calories</span>
              </div>
              <p className="font-display text-2xl font-bold">{props.caloriesConsumed} <span className="text-sm text-faint font-normal">/ {props.calorieTarget} kcal</span></p>
              <p className="text-sm text-soft mt-0.5">
                {calorieGoalReached
                  ? 'Great job! You have reached today calorie target.'
                  : `${props.remainingCalories} kcal remaining`}
              </p>
            </div>
          </div>

          {/* Quick add calories */}
          <div className="grid grid-cols-4 gap-2 mt-4">
            {QUICK_CALORIES.map((c) => (
              <button key={c} onClick={() => props.onAddCalories('Quick add', c)} className="tap-target rounded-xl py-2.5 text-sm font-semibold bg-[rgb(var(--surface-2))] hover:bg-[rgb(var(--border) / 0.3)] transition-all active:scale-95">
                +{c}
              </button>
            ))}
          </div>
          <Button fullWidth variant="ghost" className="mt-2" onClick={props.onOpenCalorieSheet}><Plus size={16} /> Log meal / custom calories</Button>

          {/* Calorie entries list */}
          {props.calorieEntries.length > 0 && (
            <div className="mt-3 pt-3 border-t border-soft space-y-2">
              {props.calorieEntries.map((e) => (
                <div key={e.id} className="flex items-center justify-between text-sm">
                  <span className="flex items-center gap-2">
                    <Utensils size={12} className="text-faint" />
                    {e.label}
                  </span>
                  <span className="flex items-center gap-2">
                    <span className="font-semibold">{e.calories} kcal</span>
                    <button onClick={() => props.onRemoveCalorie(e.id)} aria-label="Remove" className="text-faint hover:text-[rgb(var(--warning))] transition"><Trash2 size={14} /></button>
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* Calories burned from movement — prominent full-width card */}
      <Card className="relative overflow-hidden">
        <div className="absolute -right-8 -top-8 h-32 w-32 rounded-full blur-3xl opacity-15" style={{ background: '#ff7335' }} />
        <div className="relative flex items-center gap-5">
          <ProgressRing
            progress={props.burnTarget > 0 ? Math.min(100, (props.caloriesBurned / props.burnTarget) * 100) : 0}
            size={88}
            stroke={8}
            color="#ff7335"
          >
            <Zap size={20} style={{ color: '#ff7335' }} />
          </ProgressRing>
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-semibold uppercase tracking-wide text-faint">Calories burned from movement</span>
            </div>
            <p className="font-display text-2xl font-bold">{props.caloriesBurned} <span className="text-sm text-faint font-normal">/ {props.burnTarget} kcal</span></p>
            <p className="text-sm text-soft mt-0.5">
              {props.caloriesBurned >= props.burnTarget && props.burnTarget > 0
                ? 'Movement target reached — amazing work!'
                : `${Math.max(0, props.burnTarget - props.caloriesBurned)} kcal to reach your burn target`}
            </p>
          </div>
        </div>
        <div className="relative mt-3 pt-3 border-t border-soft flex items-center justify-between text-xs">
          <span className="flex items-center gap-1.5 text-soft">
            <Activity size={12} style={{ color: 'rgb(var(--accent))' }} />
            Daily deficit target: <strong className="font-semibold">{props.deficitTarget} kcal</strong>
          </span>
          <span className="font-semibold" style={{ color: props.actualDeficit >= props.deficitTarget ? 'rgb(var(--success))' : 'rgb(var(--text))' }}>
            {props.actualDeficit} / {props.deficitTarget} kcal
          </span>
        </div>
      </Card>

      {/* Auto-personalised goals */}
      <Card className="bg-gradient-to-br from-[rgb(var(--surface))] to-[rgb(var(--surface-2))]">
        <div className="flex items-center gap-2 mb-3">
          <Sparkles size={16} style={{ color: 'rgb(var(--accent))' }} />
          <p className="font-semibold text-sm">Your personalised goals</p>
        </div>
        <p className="text-xs text-soft mb-3">{props.energyRec}</p>
        <div className="grid grid-cols-3 gap-3 text-center">
          <GoalStat label="Protein" value={`${props.proteinGoal}g`} color="#ff619c" />
          <GoalStat label="Fibre" value={`${props.fibreGoal}g`} color="#2bab7c" />
          <GoalStat label="Movement" value={`${props.moveGoal}m`} color="#ff7335" />
        </div>
      </Card>

      {/* Educational tip of the day */}
      <Card className="bg-gradient-to-br from-[rgb(var(--surface))] to-[rgb(var(--surface-2))]">
        <div className="flex items-center gap-2 mb-2">
          <Sparkles size={16} style={{ color: 'rgb(var(--accent))' }} />
          <span className="text-xs font-semibold uppercase tracking-wide text-faint">Did you know</span>
        </div>
        <div className="flex items-start gap-3">
          <span className="text-3xl">{props.todayTip.emoji}</span>
          <div>
            <p className="font-display text-base font-semibold">{props.todayTip.title}</p>
            <p className="text-sm text-soft mt-1">{props.todayTip.body}</p>
          </div>
        </div>
      </Card>
    </div>
  );
}

// ============ PROGRESS TAB ============
function ProgressTab(props: {
  currentWeight: number | null;
  startingWeight: number | null;
  goalWeight: number | null;
  weightDiff: number | null;
  goalDiff: number | null;
  weeklyChange: number | null;
  monthlyChange: number | null;
  yearlyChange: number | null;
  bmi: number;
  bmiInfo: { label: string; color: string } | null;
  heightCm: number | null | undefined;
  history: WeightEntry[];
}) {
  return (
    <div className="space-y-4 animate-fade-up">
      {/* Weight summary */}
      <div className="grid grid-cols-2 gap-3">
        <Card className="p-4">
          <p className="text-xs text-faint font-semibold uppercase tracking-wide">Current</p>
          <p className="font-display text-2xl font-bold mt-1">{props.currentWeight ? `${props.currentWeight}kg` : '—'}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-faint font-semibold uppercase tracking-wide">Starting</p>
          <p className="font-display text-2xl font-bold mt-1">{props.startingWeight ? `${props.startingWeight}kg` : '—'}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-faint font-semibold uppercase tracking-wide">Goal</p>
          <p className="font-display text-2xl font-bold mt-1">{props.goalWeight ? `${props.goalWeight}kg` : '—'}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-faint font-semibold uppercase tracking-wide">Total change</p>
          <p className="font-display text-2xl font-bold mt-1" style={{ color: props.weightDiff !== null && props.weightDiff < 0 ? 'rgb(var(--success))' : 'inherit' }}>
            {props.weightDiff === null ? '—' : `${props.weightDiff > 0 ? '+' : ''}${props.weightDiff}kg`}
          </p>
        </Card>
      </div>

      {/* Period changes */}
      <div className="grid grid-cols-3 gap-3">
        <Card className="p-3 text-center">
          <p className="text-[10px] text-faint font-semibold uppercase tracking-wide">Weekly</p>
          <p className="font-display text-lg font-bold mt-1" style={{ color: props.weeklyChange !== null && props.weeklyChange < 0 ? 'rgb(var(--success))' : 'inherit' }}>
            {props.weeklyChange === null ? '—' : `${props.weeklyChange > 0 ? '+' : ''}${props.weeklyChange}kg`}
          </p>
        </Card>
        <Card className="p-3 text-center">
          <p className="text-[10px] text-faint font-semibold uppercase tracking-wide">Monthly</p>
          <p className="font-display text-lg font-bold mt-1" style={{ color: props.monthlyChange !== null && props.monthlyChange < 0 ? 'rgb(var(--success))' : 'inherit' }}>
            {props.monthlyChange === null ? '—' : `${props.monthlyChange > 0 ? '+' : ''}${props.monthlyChange}kg`}
          </p>
        </Card>
        <Card className="p-3 text-center">
          <p className="text-[10px] text-faint font-semibold uppercase tracking-wide">Yearly</p>
          <p className="font-display text-lg font-bold mt-1" style={{ color: props.yearlyChange !== null && props.yearlyChange < 0 ? 'rgb(var(--success))' : 'inherit' }}>
            {props.yearlyChange === null ? '—' : `${props.yearlyChange > 0 ? '+' : ''}${props.yearlyChange}kg`}
          </p>
        </Card>
      </div>

      {/* BMI */}
      {props.bmi > 0 && props.bmiInfo && (
        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-faint font-semibold uppercase tracking-wide">Body Mass Index</p>
              <p className="font-display text-3xl font-bold mt-1">{props.bmi.toFixed(1)}</p>
              <p className="text-sm font-semibold mt-1" style={{ color: props.bmiInfo.color }}>{props.bmiInfo.label}</p>
            </div>
            <div className="text-right text-xs text-soft max-w-[45%]">
              <p>Healthy range: 18.5–24.9</p>
              {props.heightCm && <p className="text-faint mt-1">Based on your height of {props.heightCm}cm</p>}
            </div>
          </div>
          <div className="mt-3 h-2 rounded-full overflow-hidden flex">
            <div className="flex-1" style={{ background: '#ffb388' }} />
            <div className="flex-1" style={{ background: '#2bab7c' }} />
            <div className="flex-1" style={{ background: '#ff7335' }} />
            <div className="flex-1" style={{ background: '#ff619c' }} />
          </div>
          <div className="relative h-4 mt-0.5">
            <div className="absolute w-0.5 h-3 bg-white rounded-full transition-all" style={{ left: `${Math.min(100, Math.max(0, ((props.bmi - 15) / 25) * 100))}%` }} />
          </div>
        </Card>
      )}

      {/* Weight trend graph */}
      {props.history.length >= 2 ? (
        <Card>
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp size={18} style={{ color: 'rgb(var(--primary))' }} />
            <p className="font-semibold text-sm">Weight trend</p>
          </div>
          <WeightGraph history={props.history} goalWeight={props.goalWeight} />
        </Card>
      ) : (
        <EmptyState emoji="⚖️" title="Start tracking your weight" desc="Log your weight to see trends, get personalised goals, and track your progress over time." />
      )}

      {/* Healthy Progress Summary */}
      {props.goalDiff !== null && (
        <Card className="bg-gradient-to-br from-[rgb(var(--surface))] to-[rgb(var(--surface-2))]">
          <div className="flex items-center gap-2 mb-3">
            <HeartPulse size={16} style={{ color: 'rgb(var(--accent))' }} />
            <p className="font-semibold text-sm">Healthy progress summary</p>
          </div>
          <div className="space-y-2">
            <p className="text-sm text-soft">
              {props.goalDiff > 0
                ? `You are ${Math.abs(props.goalDiff)}kg from your goal weight. ${props.goalDiff <= 2 ? 'Almost there — stay consistent.' : 'Steady progress builds lasting change.'}`
                : props.goalDiff < 0
                ? `You have moved ${Math.abs(props.goalDiff)}kg beyond your goal. Beautiful work maintaining your health.`
                : 'You are at your goal weight. Wonderful consistency.'}
            </p>
            {props.weeklyChange !== null && (
              <p className="text-xs text-soft">
                {props.weeklyChange < 0 ? `Losing ${Math.abs(props.weeklyChange)}kg/week — ` : props.weeklyChange > 0 ? `Gaining ${props.weeklyChange}kg/week — ` : ''}
                {Math.abs(props.weeklyChange) <= 1 ? 'a healthy, sustainable pace.' : 'consider a gentler pace for long-term success.'}
              </p>
            )}
          </div>
        </Card>
      )}
    </div>
  );
}

// ============ TRENDS TAB ============
function TrendsTab({ history, goalWeight }: { history: WeightEntry[]; goalWeight: number | null }) {
  const [range, setRange] = useState<TimelineRange>('weekly');

  const filtered = useMemo(() => {
    const sorted = [...history].sort((a, b) => a.log_date.localeCompare(b.log_date));
    const days = range === 'weekly' ? 7 : range === 'monthly' ? 30 : 365;
    return sorted.filter((h) => daysBetween(h.log_date, todayISO()) <= days);
  }, [history, range]);

  const avgWeight = filtered.length ? +(filtered.reduce((a, h) => a + h.weight_kg, 0) / filtered.length).toFixed(1) : 0;
  const minWeight = filtered.length ? Math.min(...filtered.map((h) => h.weight_kg)) : 0;
  const maxWeight = filtered.length ? Math.max(...filtered.map((h) => h.weight_kg)) : 0;

  return (
    <div className="space-y-4 animate-fade-up">
      <Segmented<TimelineRange>
        options={[{ id: 'weekly', label: 'Weekly' }, { id: 'monthly', label: 'Monthly' }, { id: 'yearly', label: 'Yearly' }]}
        value={range}
        onChange={setRange}
        className="mb-2"
      />

      {filtered.length === 0 ? (
        <EmptyState emoji="📈" title="No weight data yet" desc="Log your weight to see your trends over time." />
      ) : (
        <>
          <Card>
            <div className="flex items-center gap-2 mb-4">
              <TrendingUp size={18} style={{ color: 'rgb(var(--primary))' }} />
              <p className="font-semibold text-sm">Weight trend</p>
            </div>
            <WeightGraph history={filtered} goalWeight={goalWeight} />
          </Card>

          <div className="grid grid-cols-3 gap-3">
            <Card className="p-3 text-center">
              <p className="text-[10px] text-faint font-semibold uppercase tracking-wide">Average</p>
              <p className="font-display text-lg font-bold mt-1">{avgWeight}kg</p>
            </Card>
            <Card className="p-3 text-center">
              <p className="text-[10px] text-faint font-semibold uppercase tracking-wide">Lowest</p>
              <p className="font-display text-lg font-bold mt-1">{minWeight}kg</p>
            </Card>
            <Card className="p-3 text-center">
              <p className="text-[10px] text-faint font-semibold uppercase tracking-wide">Highest</p>
              <p className="font-display text-lg font-bold mt-1">{maxWeight}kg</p>
            </Card>
          </div>

          {/* Timeline list */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <History size={16} className="text-soft" />
              <h2 className="font-semibold text-sm">Timeline</h2>
            </div>
            <div className="space-y-2">
              {filtered.slice().reverse().map((h, i) => {
                const prev = filtered[filtered.length - 2 - i];
                const change = prev ? +(h.weight_kg - prev.weight_kg).toFixed(1) : null;
                return (
                  <Card key={h.id} className="p-3.5 flex items-center justify-between">
                    <div>
                      <p className="font-semibold text-sm">{h.weight_kg}kg</p>
                      <p className="text-xs text-faint">{shortDate(h.log_date)}</p>
                      {h.notes && <p className="text-xs text-soft mt-1 italic">{h.notes}</p>}
                    </div>
                    {change !== null && (
                      <span className={cn('text-xs font-semibold', change < 0 ? 'text-[rgb(var(--success))]' : change > 0 ? 'text-[rgb(var(--warning))]' : 'text-faint')}>
                        {change > 0 ? '+' : ''}{change}kg
                      </span>
                    )}
                  </Card>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

// ============ LEARN TAB ============
function LearnTab() {
  const tip = useMemo(() => dailyPick(WEIGHT_TIPS, 'weight-learn'), []);
  return (
    <div className="space-y-4 animate-fade-up">
      {WEIGHT_TIPS.map((t) => (
        <Card key={t.id} className={cn(t.id === tip.id && 'ring-1 ring-[rgb(var(--accent) / 0.3)]')}>
          <div className="flex items-start gap-3">
            <span className="text-3xl shrink-0">{t.emoji}</span>
            <div>
              <p className="font-display text-base font-semibold">{t.title}</p>
              <p className="text-sm text-soft mt-1">{t.body}</p>
            </div>
          </div>
        </Card>
      ))}
      <Card className="bg-gradient-to-br from-[rgb(var(--surface))] to-[rgb(var(--surface-2))]">
        <div className="flex items-start gap-3">
          <Info size={18} style={{ color: 'rgb(var(--accent))' }} className="shrink-0 mt-0.5" />
          <p className="text-sm text-soft">
            Remember: the scale is just one measure of health. How you feel, how your clothes fit, and your energy levels are all equally important.
          </p>
        </div>
      </Card>
    </div>
  );
}

// ============ SHARED COMPONENTS ============
function WeightGraph({ history, goalWeight }: { history: WeightEntry[]; goalWeight: number | null }) {
  const sorted = [...history].sort((a, b) => a.log_date.localeCompare(b.log_date));
  const weights = sorted.map((h) => h.weight_kg);
  const min = Math.min(...weights, goalWeight ?? Infinity);
  const max = Math.max(...weights, goalWeight ?? -Infinity);
  const range = max - min || 1;
  const W = 300;
  const H = 120;
  const pad = 10;

  const points = sorted.map((h, i) => {
    const x = pad + (i / Math.max(1, sorted.length - 1)) * (W - pad * 2);
    const y = pad + (1 - (h.weight_kg - min) / range) * (H - pad * 2);
    return { x, y, date: h.log_date, weight: h.weight_kg };
  });

  const path = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  const goalY = goalWeight ? pad + (1 - (goalWeight - min) / range) * (H - pad * 2) : null;

  return (
    <div className="w-full overflow-x-auto">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ minWidth: 280 }}>
        <defs>
          <linearGradient id="weightGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgb(var(--primary))" stopOpacity="0.3" />
            <stop offset="100%" stopColor="rgb(var(--primary))" stopOpacity="0" />
          </linearGradient>
        </defs>
        {goalY !== null && (
          <>
            <line x1={pad} y1={goalY} x2={W - pad} y2={goalY} stroke="rgb(var(--accent))" strokeWidth="1" strokeDasharray="4 4" opacity="0.6" />
            <text x={W - pad} y={goalY - 4} textAnchor="end" fill="rgb(var(--accent))" fontSize="9">Goal {goalWeight}kg</text>
          </>
        )}
        {points.length > 1 && <path d={`${path} L ${points[points.length - 1].x} ${H - pad} L ${points[0].x} ${H - pad} Z`} fill="url(#weightGrad)" />}
        <path d={path} fill="none" stroke="rgb(var(--primary))" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ strokeDasharray: 1000, strokeDashoffset: 1000, animation: 'draw 1.5s ease-out forwards' }} />
        {points.map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r="3" fill="rgb(var(--primary))" />
        ))}
      </svg>
      <div className="flex justify-between text-[10px] text-faint mt-1 px-2">
        <span>{sorted[0] ? shortDate(sorted[0].log_date) : ''}</span>
        <span>{sorted[sorted.length - 1] ? shortDate(sorted[sorted.length - 1].log_date) : ''}</span>
      </div>
    </div>
  );
}

function GoalStat({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div className="rounded-2xl bg-[rgb(var(--surface-2))] p-3">
      <p className="font-display text-lg font-bold" style={{ color }}>{value}</p>
      <p className="text-[11px] text-soft mt-0.5">{label}</p>
    </div>
  );
}
