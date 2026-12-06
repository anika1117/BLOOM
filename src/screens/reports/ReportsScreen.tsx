import { useEffect, useMemo, useState, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useNav } from '@/context/NavContext';
import { fetchLogsRange, fetchCycles, fetchMedications, fetchWeightHistory, fetchAchievements } from '@/lib/api';
import { supabase } from '@/lib/supabase';
import type { DailyLog, PeriodCycle, Medication, MedicationCheck, WeightEntry, Achievement } from '@/lib/types';
import { ACHIEVEMENTS, MOODS, TARGETS } from '@/lib/constants';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Segmented } from '@/components/ui/Controls';
import { EmptyState, ErrorState } from '@/components/ui/Feedback';
import { ProgressRing } from '@/components/ui/ProgressRing';
import { ArrowLeft, Sparkles, Activity, Moon, Download, Flower2, Check } from 'lucide-react';
import { isoDate, todayISO, addDays, computeHealthScore, totalActivityMinutes, avgCycleLength, consecutiveDayStreak, daysBetween, formatRelative, dailyPick, calorieTargetFor, deficitTargetFor, currentDeficit } from '@/lib/utils';
import { DAILY_MOTIVATIONS } from '@/lib/moduleData';
import { cn } from '@/lib/cn';

type Tab = 'overview' | 'trends' | 'achievements' | 'export';
type Range = 'week' | 'month' | 'year';

export function ReportsScreen() {
  const { user } = useAuth();
  const { back } = useNav();
  const [tab, setTab] = useState<Tab>('overview');
  const [range, setRange] = useState<Range>('week');
  const [logs, setLogs] = useState<DailyLog[]>([]);
  const [cycles, setCycles] = useState<PeriodCycle[]>([]);
  const [meds, setMeds] = useState<Medication[]>([]);
  const [medChecks, setMedChecks] = useState<MedicationCheck[]>([]);
  const [weights, setWeights] = useState<WeightEntry[]>([]);
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [exporting, setExporting] = useState(false);

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setLoadError(false);
    try {
      const days = 365;
      const end = new Date();
      const start = addDays(end, -(days - 1));
      const [l, c, m, w, ach, mcRes] = await Promise.all([
        fetchLogsRange(user.id, isoDate(start), isoDate(end)),
        fetchCycles(user.id),
        fetchMedications(user.id),
        fetchWeightHistory(user.id),
        fetchAchievements(user.id),
        supabase
          .from('medication_checks')
          .select('*')
          .eq('user_id', user.id)
          .gte('check_date', isoDate(start))
          .order('check_date', { ascending: true }),
      ]);
      if (mcRes.error) throw mcRes.error;
      setLogs(l);
      setCycles(c);
      setMeds(m);
      setWeights(w);
      setAchievements(ach);
      setMedChecks((mcRes.data ?? []) as MedicationCheck[]);
    } catch (e) {
      console.error('reports load error', e);
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    load();
  }, [load]);

  const rangeLogs = useMemo(() => {
    const days = range === 'week' ? 7 : range === 'month' ? 30 : 365;
    const cutoff = isoDate(addDays(new Date(), -(days - 1)));
    return logs.filter((l) => l.log_date >= cutoff);
  }, [logs, range]);

  if (loading) return <div className="px-5 py-6 space-y-4"><div className="skeleton h-16 rounded-3xl" /><div className="skeleton h-40 rounded-3xl" /></div>;
  if (loadError) {
    return (
      <div className="px-5 pt-6 pb-28 max-w-2xl mx-auto">
        <div className="flex items-center gap-3 mb-5">
          <button onClick={back} aria-label="Back" className="tap-target rounded-full p-2 hover:bg-[rgb(var(--bg-soft))] transition"><ArrowLeft size={22} /></button>
          <h1 className="font-display text-2xl font-semibold tracking-tight">Your report</h1>
        </div>
        <ErrorState onRetry={load} />
      </div>
    );
  }

  return (
    <div className="px-5 pt-6 pb-28 max-w-2xl mx-auto">
      <div className="flex items-center gap-3 mb-5">
        <button onClick={back} aria-label="Back" className="tap-target rounded-full p-2 hover:bg-[rgb(var(--bg-soft))] transition"><ArrowLeft size={22} /></button>
        <h1 className="font-display text-2xl font-semibold tracking-tight">Your report</h1>
      </div>

      <div className="flex p-1 surface-2 rounded-2xl border border-soft gap-1 mb-5">
        {(['overview', 'trends', 'achievements', 'export'] as Tab[]).map((t) => (
          <button key={t} onClick={() => setTab(t)} aria-pressed={tab === t}
            className={cn('flex-1 tap-target rounded-xl px-2 py-2 text-sm font-semibold transition-all capitalize',
              tab === t ? 'gradient-bloom text-white shadow-soft' : 'text-soft')}>
            {t}
          </button>
        ))}
      </div>

      {tab === 'overview' && <OverviewTab logs={rangeLogs} medChecks={medChecks} meds={meds} achievements={achievements} range={range} onRangeChange={setRange} />}
      {tab === 'trends' && <TrendsTab logs={logs} cycles={cycles} weights={weights} range={range} onRangeChange={setRange} />}
      {tab === 'achievements' && <AchievementsTab achievements={achievements} />}
      {tab === 'export' && <ExportTab logs={rangeLogs} cycles={cycles} medChecks={medChecks} meds={meds} weights={weights} achievements={achievements} range={range} onRangeChange={setRange} onExport={(text) => downloadReport(text, range)} exporting={exporting} setExporting={setExporting} />}
    </div>
  );
}

// ============ OVERVIEW TAB ============
function OverviewTab({ logs, medChecks, meds, achievements, range, onRangeChange }: {
  logs: DailyLog[]; medChecks: MedicationCheck[]; meds: Medication[]; achievements: Achievement[]; range: Range; onRangeChange: (r: Range) => void;
}) {
  const avgScore = logs.length ? Math.round(logs.reduce((a, l) => a + computeHealthScore(l), 0) / logs.length) : 0;
  const streak = useMemo(() => consecutiveDayStreak(logs, (l) => computeHealthScore(l) > 0, { allowTodayPending: true }), [logs]);

  const biggest = useMemo(() => {
    const have = new Set(achievements.map((a) => a.achievement_id));
    const all = ACHIEVEMENTS.filter((a) => have.has(a.id));
    return all.sort((a, b) => TIER_ORDER[b.tier] - TIER_ORDER[a.tier])[0];
  }, [achievements]);

  const hydrationHits = logs.filter((l) => (l.hydration_glasses ?? 0) >= TARGETS.hydration_glasses).length;
  const sleepHits = logs.filter((l) => (l.sleep_hours ?? 0) >= TARGETS.sleep_hours).length;
  const moveHits = logs.filter((l) => totalActivityMinutes(l) >= 30).length;
  const medAdherence = medChecks.length ? Math.round((medChecks.filter((c) => c.taken).length / medChecks.length) * 100) : 0;

  const insight = useMemo(() => generateInsight(logs, range), [logs, range]);
  const motivation = useMemo(() => dailyPick(DAILY_MOTIVATIONS, 'report'), []);

  return (
    <div className="space-y-4 animate-fade-up">
      <Segmented<Range>
        options={[{ id: 'week', label: 'Weekly' }, { id: 'month', label: 'Monthly' }, { id: 'year', label: 'Yearly' }]}
        value={range}
        onChange={onRangeChange}
        className="mb-2"
      />

      {logs.length === 0 ? (
        <EmptyState emoji="📊" title="No data yet" desc={`Log a few days to see your ${range} story unfold.`} />
      ) : (
        <>
          {/* Bloom Score — reduced prominence */}
          <Card className="flex items-center gap-5">
            <ProgressRing progress={avgScore} size={90} stroke={9} color="rgb(var(--primary))">
              <span className="font-display text-xl font-bold">{avgScore}</span>
              <span className="text-[9px] text-faint uppercase">score</span>
            </ProgressRing>
            <div className="flex-1">
              <p className="text-xs text-soft font-semibold uppercase tracking-wide">Average bloom score</p>
              <p className="font-display text-lg font-semibold mt-1">{range === 'week' ? 'This week' : range === 'month' ? 'This month' : 'This year'}</p>
              <p className="text-sm text-soft">{logs.length} days logged</p>
            </div>
          </Card>

          {/* AI Insight */}
          <Card className="bg-gradient-to-br from-[rgb(var(--surface))] to-[rgb(var(--surface-2))]">
            <div className="flex items-center gap-2 mb-2">
              <Sparkles size={16} style={{ color: 'rgb(var(--accent))' }} />
              <p className="font-semibold text-sm">AI Insight</p>
            </div>
            <p className="text-sm text-soft">{insight}</p>
          </Card>

          {/* Movement breakdown — session-derived daily totals */}
          <MovementBreakdownCard logs={logs} />

          {/* Goal completion */}
          <Card>
            <p className="font-semibold text-sm mb-3">Goal completion</p>
            <div className="space-y-3">
              <GoalBar label="Hydration days" value={hydrationHits} total={logs.length} color="#2bab7c" />
              <GoalBar label="Sleep days (7h+)" value={sleepHits} total={logs.length} color="#603fbd" />
              <GoalBar label="Movement days" value={moveHits} total={logs.length} color="#ff7335" />
              {meds.length > 0 && <GoalBar label="Medication adherence" value={medAdherence} total={100} color="rgb(var(--primary))" suffix="%" />}
            </div>
          </Card>

          {/* Current streak */}
          <Card className="flex items-center gap-4">
            <div className="grid place-items-center h-12 w-12 rounded-2xl" style={{ background: 'rgb(255 115 53 / 0.15)' }}>
              <Flower2 size={22} style={{ color: '#ff7335' }} />
            </div>
            <div>
              <p className="font-semibold text-sm">Current streak</p>
              <p className="text-sm text-soft">{streak > 0 ? `${streak} day${streak === 1 ? '' : 's'} of showing up` : 'Start today to build a streak'}</p>
            </div>
          </Card>

          {/* Biggest achievement */}
          {biggest && (
            <Card className="flex items-center gap-4">
              <div className="grid place-items-center h-12 w-12 rounded-2xl" style={{ background: `${TIER_COLOR[biggest.tier]}22` }}>
                <span className="text-2xl">{biggest.emoji}</span>
              </div>
              <div>
                <p className="font-semibold text-sm">Biggest achievement</p>
                <p className="text-sm text-soft">{biggest.title} — {biggest.desc}</p>
              </div>
            </Card>
          )}

          {/* Motivational message */}
          <Card className="bg-gradient-to-br from-[rgb(var(--surface))] to-[rgb(var(--surface-2))] text-center">
            <span className="text-3xl block mb-2">{motivation.emoji}</span>
            <p className="font-display text-base font-medium italic">{motivation.text}</p>
          </Card>
        </>
      )}
    </div>
  );
}

// ============ TRENDS TAB ============
function TrendsTab({ logs, cycles, weights, range, onRangeChange }: {
  logs: DailyLog[]; cycles: PeriodCycle[]; weights: WeightEntry[]; range: Range; onRangeChange: (r: Range) => void;
}) {
  const rangeLogs = useMemo(() => {
    const days = range === 'week' ? 7 : range === 'month' ? 30 : 365;
    const cutoff = isoDate(addDays(new Date(), -(days - 1)));
    return logs.filter((l) => l.log_date >= cutoff).sort((a, b) => a.log_date.localeCompare(b.log_date));
  }, [logs, range]);

  return (
    <div className="space-y-4 animate-fade-up">
      <Segmented<Range>
        options={[{ id: 'week', label: 'Weekly' }, { id: 'month', label: 'Monthly' }, { id: 'year', label: 'Yearly' }]}
        value={range}
        onChange={onRangeChange}
        className="mb-2"
      />

      {rangeLogs.length === 0 && weights.length === 0 && cycles.length === 0 ? (
        <EmptyState emoji="📈" title="Start logging today" desc="Your beautiful trend graphs will appear here." />
      ) : (
        <>
          <TrendCard title="Hydration" emoji="💧" color="#2bab7c" logs={rangeLogs} valueField="hydration_glasses" unit=" glasses" goal={TARGETS.hydration_glasses} insight={hydrationInsight(rangeLogs)} />
          <TrendCard title="Protein" emoji="🥚" color="#ff619c" logs={rangeLogs} valueField="protein_g" unit="g" goal={75} insight={proteinInsight(rangeLogs)} />
          <TrendCard title="Fibre" emoji="🥦" color="#2bab7c" logs={rangeLogs} valueField="fibre_g" unit="g" goal={TARGETS.fibre_g} insight={fibreInsight(rangeLogs)} />
          <TrendCard title="Movement" emoji="🏃" color="#ff7335" logs={rangeLogs} valueField="activity_minutes" valueFn={totalActivityMinutes} unit=" min" goal={30} insight={movementInsight(rangeLogs)} />
          <TrendCard title="Sleep" emoji="😴" color="#603fbd" logs={rangeLogs} valueField="sleep_hours" unit="h" goal={8} insight={sleepInsight(rangeLogs)} />
          <MoodTrendCard logs={rangeLogs} />
          {weights.length > 0 && <WeightTrendCard weights={weights} range={range} />}
          <CalorieTrendCard logs={rangeLogs} weights={weights} />
          {cycles.length > 0 && <CycleTrendCard cycles={cycles} />}
        </>
      )}
    </div>
  );
}

function TrendCard({ title, emoji, color, logs, valueField, valueFn, unit, goal, insight }: {
  title: string; emoji: string; color: string; logs: DailyLog[]; valueField: keyof DailyLog; valueFn?: (log: DailyLog) => number; unit: string; goal: number; insight: string;
}) {
  const values = logs.map((l) => valueFn ? valueFn(l) : ((l[valueField] as number) ?? 0));
  const validValues = values.filter((v) => v > 0);
  const avg = validValues.length ? +(validValues.reduce((a, b) => a + b, 0) / validValues.length).toFixed(1) : 0;
  const best = validValues.length ? Math.max(...validValues) : 0;
  const goalHits = validValues.filter((v) => v >= goal).length;
  const goalPct = validValues.length ? Math.round((goalHits / validValues.length) * 100) : 0;

  // streak
  let streak = 0;
  for (let i = values.length - 1; i >= 0; i--) {
    if (values[i] >= goal) streak++; else break;
  }

  return (
    <Card className="p-4">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="text-xl">{emoji}</span>
          <p className="font-semibold text-sm">{title}</p>
        </div>
        <span className="text-xs font-bold" style={{ color }}>{goalPct}% goal</span>
      </div>

      {validValues.length > 1 && <LineGraph values={values} color={color} goal={goal} />}

      <div className="grid grid-cols-3 gap-3 mt-4">
        <TrendStat label="Average" value={`${avg}${unit}`} />
        <TrendStat label="Best day" value={`${best}${unit}`} />
        <TrendStat label="Streak" value={`${streak}d`} />
      </div>

      <div className="mt-3 pt-3 border-t border-soft flex items-start gap-2">
        <Sparkles size={12} style={{ color: 'rgb(var(--accent))' }} className="shrink-0 mt-0.5" />
        <p className="text-xs text-soft">{insight}</p>
      </div>
    </Card>
  );
}

function MoodTrendCard({ logs }: { logs: DailyLog[] }) {
  const moods = logs.filter((l) => l.mood).map((l) => l.mood!) as string[];
  if (moods.length === 0) return null;
  const counts: Record<string, number> = {};
  moods.forEach((m) => { counts[m] = (counts[m] || 0) + 1; });
  const avg = moods.reduce((a, m) => a + (MOOD_SCORE[m] ?? 3), 0) / moods.length;
  const avgEmoji = avg >= 4.5 ? '😊' : avg >= 3.5 ? '😌' : avg >= 2.5 ? '😐' : avg >= 1.5 ? '😔' : '😣';
  const avgLabel = avg >= 4.5 ? 'Mostly happy' : avg >= 3.5 ? 'Mostly calm' : avg >= 2.5 ? 'Balanced' : avg >= 1.5 ? 'Low energy' : 'Stressed';

  // Mood vs Sleep
  const withSleep = logs.filter((l) => l.mood && l.sleep_hours != null && (l.sleep_hours ?? 0) > 0);
  const goodSleepMoods = withSleep.filter((l) => (l.sleep_hours ?? 0) >= 7);
  const poorSleepMoods = withSleep.filter((l) => (l.sleep_hours ?? 0) < 7);
  const goodSleepAvg = goodSleepMoods.length ? goodSleepMoods.reduce((a, l) => a + (MOOD_SCORE[l.mood!] ?? 3), 0) / goodSleepMoods.length : 0;
  const poorSleepAvg = poorSleepMoods.length ? poorSleepMoods.reduce((a, l) => a + (MOOD_SCORE[l.mood!] ?? 3), 0) / poorSleepMoods.length : 0;
  const sleepInsight = goodSleepAvg > poorSleepAvg + 0.5
    ? 'Your mood improves on days after 7+ hours of sleep.'
    : 'Keep logging sleep and mood together to see how they connect.';

  // Mood vs Movement
  const withMove = logs.filter((l) => l.mood && totalActivityMinutes(l) > 0);
  const noMove = logs.filter((l) => l.mood && totalActivityMinutes(l) === 0);
  const moveAvg = withMove.length ? withMove.reduce((a, l) => a + (MOOD_SCORE[l.mood!] ?? 3), 0) / withMove.length : 0;
  const noMoveAvg = noMove.length ? noMove.reduce((a, l) => a + (MOOD_SCORE[l.mood!] ?? 3), 0) / noMove.length : 0;
  const moveInsight = moveAvg > noMoveAvg + 0.5
    ? 'Your mood tends to improve on days when you move your body.'
    : 'Movement and mood seem independent — both are valuable.';

  return (
    <Card className="p-4">
      <div className="flex items-center gap-2 mb-3">
        <span className="text-xl">😊</span>
        <p className="font-semibold text-sm">Mood</p>
      </div>
      {/* Average mood */}
      <div className="flex items-center gap-3 mb-4">
        <span className="text-3xl">{avgEmoji}</span>
        <div>
          <p className="font-display text-lg font-bold">{avgLabel}</p>
          <p className="text-[10px] text-faint">{moods.length} check-ins · avg {avg.toFixed(1)}/5</p>
        </div>
      </div>
      {/* Mood distribution */}
      <div className="space-y-2 mb-4">
        {Object.entries(counts).sort((a, b) => b[1] - a[1]).map(([id, count]) => {
          const m = MOODS.find((mo) => mo.id === id);
          if (!m) return null;
          const pctVal = Math.round((count / moods.length) * 100);
          return (
            <div key={id} className="flex items-center gap-2">
              <span className="text-base w-5">{m.emoji}</span>
              <span className="text-xs w-16 text-soft">{m.label}</span>
              <div className="flex-1 h-2.5 rounded-full bg-[rgb(var(--border) / 0.4)] overflow-hidden">
                <div className="h-full rounded-full transition-all duration-700" style={{ width: `${pctVal}%`, background: m.color }} />
              </div>
              <span className="text-[10px] font-semibold w-8 text-right">{pctVal}%</span>
            </div>
          );
        })}
      </div>
      {/* Mood vs Sleep */}
      <div className="pt-3 border-t border-soft flex items-start gap-2 mb-2">
        <Moon size={14} style={{ color: '#603fbd' }} className="shrink-0 mt-0.5" />
        <p className="text-xs text-soft">{sleepInsight}</p>
      </div>
      {/* Mood vs Movement */}
      <div className="flex items-start gap-2 mb-3">
        <Activity size={14} style={{ color: '#ff7335' }} className="shrink-0 mt-0.5" />
        <p className="text-xs text-soft">{moveInsight}</p>
      </div>
      {/* AI Insight */}
      <div className="pt-3 border-t border-soft flex items-start gap-2">
        <Sparkles size={12} style={{ color: 'rgb(var(--accent))' }} className="shrink-0 mt-0.5" />
        <p className="text-xs text-soft">{moodReportInsight(avg, moods.length)}</p>
      </div>
    </Card>
  );
}

function moodReportInsight(avg: number, count: number): string {
  if (avg >= 4) return `Your emotional wellbeing is strong — averaging ${avg.toFixed(1)}/5 across ${count} check-ins.`;
  if (avg >= 3) return `You are maintaining balance — steady at ${avg.toFixed(1)}/5. Consistency is beautiful.`;
  if (avg >= 2) return `This period has been a bit harder. Be gentle with yourself — every check-in is a step forward.`;
  return `It has been a tough period. Consider a breathing exercise or reaching out to someone you trust.`;
}

const MOOD_SCORE: Record<string, number> = { happy: 5, motivated: 4.5, calm: 4, neutral: 3, sad: 2, anxious: 1.5, stressed: 1, angry: 0.5 };

function WeightTrendCard({ weights, range }: { weights: WeightEntry[]; range: Range }) {
  const sorted = [...weights].sort((a, b) => a.log_date.localeCompare(b.log_date));
  const cutoff = range === 'week' ? 7 : range === 'month' ? 30 : 365;
  const filtered = sorted.slice(-cutoff);
  if (filtered.length === 0) return null;
  const vals = filtered.map((w) => w.weight_kg);
  const avg = +(vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1);
  const trend = vals.length >= 2 ? +(vals[vals.length - 1] - vals[0]).toFixed(1) : 0;
  const trendLabel = trend < 0 ? `${Math.abs(trend)}kg lost` : trend > 0 ? `${trend}kg gained` : 'stable';

  // Check if weight has been stable for 3+ weeks
  const stableWeeks = (() => {
    if (filtered.length < 2) return 0;
    let weeks = 0;
    for (let i = filtered.length - 1; i >= 1; i--) {
      const diff = Math.abs(filtered[i].weight_kg - filtered[i - 1].weight_kg);
      if (diff <= 0.3) weeks++;
      else break;
    }
    return weeks;
  })();

  const insight = stableWeeks >= 3
    ? 'Your weight has remained stable for the last three weeks. Remember that healthy progress is not always reflected immediately on the scale.'
    : trend < 0
    ? `You have lost ${Math.abs(trend)}kg during this period. Steady, sustainable progress.`
    : trend > 0
    ? `Weight has increased by ${trend}kg. This can be normal due to water retention, hormones, or muscle gain.`
    : 'Your weight has been stable. Consistency is key.';

  return (
    <Card className="p-4">
      <div className="flex items-center gap-2 mb-3">
        <span className="text-xl">⚖️</span>
        <p className="font-semibold text-sm">Weight</p>
      </div>
      <LineGraph values={vals} color="rgb(var(--primary))" />
      <div className="grid grid-cols-3 gap-3 mt-4">
        <TrendStat label="Current" value={`${filtered[filtered.length - 1].weight_kg}kg`} />
        <TrendStat label="Average" value={`${avg}kg`} />
        <TrendStat label="Trend" value={trendLabel} />
      </div>
      <div className="mt-3 pt-3 border-t border-soft flex items-start gap-2">
        <Sparkles size={12} style={{ color: 'rgb(var(--accent))' }} className="shrink-0 mt-0.5" />
        <p className="text-xs text-soft">{insight}</p>
      </div>
    </Card>
  );
}

function CalorieTrendCard({ logs, weights }: { logs: DailyLog[]; weights: WeightEntry[] }) {
  const currentWeight = weights[0]?.weight_kg ?? 0;
  const target = calorieTargetFor(currentWeight);
  const deficitGoal = deficitTargetFor(currentWeight);

  const consumedVals = logs.map((l) => l.calories_consumed ?? 0);
  const burnedVals = logs.map((l) => l.calories_burned ?? 0);
  const deficitVals = logs.map((l) => currentDeficit(l.calories_consumed ?? 0, target, l.calories_burned ?? 0));

  const hasData = consumedVals.some((v) => v > 0) || burnedVals.some((v) => v > 0);
  if (!hasData) return null;

  const avgConsumed = consumedVals.filter((v) => v > 0).length ? Math.round(consumedVals.filter((v) => v > 0).reduce((a, b) => a + b, 0) / consumedVals.filter((v) => v > 0).length) : 0;
  const avgBurned = burnedVals.filter((v) => v > 0).length ? Math.round(burnedVals.filter((v) => v > 0).reduce((a, b) => a + b, 0) / burnedVals.filter((v) => v > 0).length) : 0;
  const avgDeficit = deficitVals.filter((v) => v > 0).length ? Math.round(deficitVals.filter((v) => v > 0).reduce((a, b) => a + b, 0) / deficitVals.filter((v) => v > 0).length) : 0;

  const proteinVals = logs.map((l) => l.protein_g ?? 0);
  const fibreVals = logs.map((l) => l.fibre_g ?? 0);
  const avgProtein = proteinVals.filter((v) => v > 0).length ? Math.round(proteinVals.filter((v) => v > 0).reduce((a, b) => a + b, 0) / proteinVals.filter((v) => v > 0).length) : 0;
  const avgFibre = fibreVals.filter((v) => v > 0).length ? Math.round(fibreVals.filter((v) => v > 0).reduce((a, b) => a + b, 0) / fibreVals.filter((v) => v > 0).length) : 0;

  const proteinImproved = proteinVals.length >= 4 && avgProtein > (proteinVals.slice(0, Math.floor(proteinVals.length / 2)).reduce((a, b) => a + b, 0) / Math.max(1, Math.floor(proteinVals.length / 2)));

  const insight = proteinImproved
    ? 'Your protein intake has improved since your last weight update. Great work supporting your metabolism.'
    : avgDeficit >= deficitGoal
    ? `You are consistently hitting your daily deficit target of ${deficitGoal} kcal. Excellent work staying within your nutrition goal.`
    : avgConsumed > 0
    ? `Averaging ${avgConsumed} kcal/day against a target of ${target} kcal. ${avgConsumed <= target ? 'Beautifully within range.' : 'Slightly over — no guilt, just awareness.'}`
    : 'Start logging calories to see your nutrition trends here.';

  return (
    <Card className="p-4">
      <div className="flex items-center gap-2 mb-3">
        <span className="text-xl">🔥</span>
        <p className="font-semibold text-sm">Calories & Deficit</p>
      </div>
      {consumedVals.filter((v) => v > 0).length > 1 && <LineGraph values={consumedVals} color="#ff8c69" goal={target} />}
      <div className="grid grid-cols-3 gap-3 mt-4">
        <TrendStat label="Avg consumed" value={avgConsumed > 0 ? `${avgConsumed}` : '—'} />
        <TrendStat label="Avg burned" value={avgBurned > 0 ? `${avgBurned}` : '—'} />
        <TrendStat label="Avg deficit" value={avgDeficit > 0 ? `${avgDeficit}` : '—'} />
      </div>
      <div className="grid grid-cols-2 gap-3 mt-2">
        <TrendStat label="Avg protein" value={avgProtein > 0 ? `${avgProtein}g` : '—'} />
        <TrendStat label="Avg fibre" value={avgFibre > 0 ? `${avgFibre}g` : '—'} />
      </div>
      <div className="mt-3 pt-3 border-t border-soft flex items-start gap-2">
        <Sparkles size={12} style={{ color: 'rgb(var(--accent))' }} className="shrink-0 mt-0.5" />
        <p className="text-xs text-soft">{insight}</p>
      </div>
    </Card>
  );
}

function CycleTrendCard({ cycles }: { cycles: PeriodCycle[] }) {
  const sorted = [...cycles].sort((a, b) => a.start_date.localeCompare(b.start_date));
  const lengths: number[] = [];
  for (let i = 0; i < sorted.length - 1; i++) {
    const len = daysBetween(sorted[i].start_date, sorted[i + 1].start_date);
    if (len > 0) lengths.push(len);
  }
  const avg = avgCycleLength(cycles) ?? 0;
  const isIrregular = lengths.length >= 2 && (Math.max(...lengths) - Math.min(...lengths) > 7);

  return (
    <Card className="p-4">
      <div className="flex items-center gap-2 mb-3">
        <span className="text-xl">🌸</span>
        <p className="font-semibold text-sm">Period Cycle</p>
      </div>
      <div className="grid grid-cols-3 gap-3">
        <TrendStat label="Cycles" value={`${cycles.length}`} />
        <TrendStat label="Avg length" value={avg ? `${avg}d` : '—'} />
        <TrendStat label="Regularity" value={isIrregular ? 'Variable' : 'Regular'} />
      </div>
      {lengths.length > 0 && (
        <div className="mt-3 pt-3 border-t border-soft flex items-end justify-between gap-1 h-16">
          {lengths.slice(-10).map((l, i) => (
            <div key={i} className="flex-1 flex flex-col items-center">
              <div className="w-full rounded-t-md" style={{ height: `${Math.min(100, (l / 40) * 100)}%`, background: 'rgb(var(--accent))' }} />
              <span className="text-[8px] text-faint mt-0.5">{l}d</span>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}

function LineGraph({ values, color, goal }: { values: number[]; color: string; goal?: number }) {
  const W = 300; const H = 80; const pad = 8;
  const max = Math.max(...values, goal ?? 0, 1);
  const validMin = values.filter((v) => v > 0);
  const min = validMin.length ? Math.min(...validMin) : 0;
  const range = max - min || 1;
  const points = values.map((v, i) => ({
    x: pad + (i / Math.max(1, values.length - 1)) * (W - pad * 2),
    y: pad + (1 - (v - min) / range) * (H - pad * 2),
  }));
  const path = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full">
      <defs>
        <linearGradient id={`grad-${color}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.25" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      {goal && (() => {
        const gy = pad + (1 - (goal - min) / range) * (H - pad * 2);
        return <line x1={pad} y1={gy} x2={W - pad} y2={gy} stroke={color} strokeWidth="1" strokeDasharray="3 3" opacity="0.4" />;
      })()}
      {points.length > 1 && <path d={`${path} L ${points[points.length - 1].x} ${H - pad} L ${points[0].x} ${H - pad} Z`} fill={`url(#grad-${color})`} />}
      <path d={path} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ strokeDasharray: 1000, strokeDashoffset: 1000, animation: 'draw 1.5s ease-out forwards' }} />
      {points.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r="2.5" fill={color} />)}
    </svg>
  );
}

// ============ ACHIEVEMENTS TAB ============
function AchievementsTab({ achievements }: { achievements: Achievement[] }) {
  const have = new Set(achievements.map((a) => a.achievement_id));
  const unlocked = ACHIEVEMENTS.filter((a) => have.has(a.id));
  const locked = ACHIEVEMENTS.filter((a) => !have.has(a.id));

  return (
    <div className="space-y-4 animate-fade-up">
      <Card className="text-center">
        <p className="font-display text-3xl font-bold">{unlocked.length}</p>
        <p className="text-sm text-soft">of {ACHIEVEMENTS.length} unlocked</p>
      </Card>

      {unlocked.length > 0 && (
        <div>
          <h2 className="font-semibold text-sm mb-3">Unlocked</h2>
          <div className="grid grid-cols-2 gap-3">
            {unlocked.map((def) => {
              const entry = achievements.find((e) => e.achievement_id === def.id);
              const color = TIER_COLOR[def.tier];
              return (
                <Card key={def.id} className="p-4 text-center animate-bloom">
                  <div className="grid place-items-center h-14 w-14 rounded-2xl mx-auto mb-2" style={{ background: `${color}22` }}>
                    <span className="text-2xl">{def.emoji}</span>
                  </div>
                  <p className="font-semibold text-sm">{def.title}</p>
                  <p className="text-xs text-soft mt-0.5">{def.desc}</p>
                  {def.reward && <p className="text-[10px] text-faint mt-2">{def.reward}</p>}
                  {entry && <p className="text-[10px] text-faint mt-1">{formatRelative(entry.unlocked_at)}</p>}
                  <span className="inline-block mt-2 text-[9px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full" style={{ background: `${color}22`, color }}>{def.tier}</span>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {locked.length > 0 && (
        <div>
          <h2 className="font-semibold text-sm mb-3">Locked</h2>
          <div className="grid grid-cols-2 gap-3">
            {locked.map((def) => {
              return (
                <Card key={def.id} className="p-4 text-center opacity-60">
                  <div className="grid place-items-center h-14 w-14 rounded-2xl mx-auto mb-2 border-2 border-dashed border-soft">
                    <span className="text-2xl grayscale">{def.emoji}</span>
                  </div>
                  <p className="font-semibold text-sm">{def.title}</p>
                  <p className="text-xs text-soft mt-0.5">{def.desc}</p>
                </Card>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

// ============ EXPORT TAB ============
function ExportTab({ logs, cycles, medChecks, meds, weights, achievements, range, onRangeChange, onExport, exporting, setExporting }: {
  logs: DailyLog[]; cycles: PeriodCycle[]; medChecks: MedicationCheck[]; meds: Medication[]; weights: WeightEntry[]; achievements: Achievement[]; range: Range; onRangeChange: (r: Range) => void; onExport: (text: string) => void; exporting: boolean; setExporting: (v: boolean) => void;
}) {
  function doExport() {
    setExporting(true);
    const text = buildExportText(logs, cycles, medChecks, meds, weights, achievements, range);
    onExport(text);
    setExporting(false);
  }

  return (
    <div className="space-y-4 animate-fade-up">
      <Segmented<Range>
        options={[{ id: 'week', label: 'Weekly' }, { id: 'month', label: 'Monthly' }, { id: 'year', label: 'Yearly' }]}
        value={range}
        onChange={onRangeChange}
        className="mb-2"
      />
      <Card>
        <div className="flex items-center gap-3 mb-4">
          <Download size={20} style={{ color: 'rgb(var(--accent))' }} />
          <div>
            <p className="font-semibold text-sm">Export your report</p>
            <p className="text-xs text-soft">Download a text summary of your wellness journey</p>
          </div>
        </div>
        <div className="space-y-2 mb-4">
          {['Hydration', 'Protein', 'Fibre', 'Movement', 'Sleep', 'Mood', 'Weight', 'Cycle', 'Achievements', 'Personalised Summary', 'Motivational Closing'].map((item) => (
            <div key={item} className="flex items-center gap-2 text-sm text-soft">
              <Check size={14} style={{ color: 'rgb(var(--success))' }} /> {item}
            </div>
          ))}
        </div>
        <Button fullWidth onClick={doExport} disabled={exporting || logs.length === 0}>
          <Download size={18} /> Export {range} report
        </Button>
      </Card>
      {logs.length === 0 && <EmptyState emoji="📊" title="No data to export" desc="Log a few days first, then export your report." />}
    </div>
  );
}

// ============ HELPERS ============
const TIER_ORDER: Record<string, number> = { bronze: 1, silver: 2, gold: 3, bloom: 4 };
const TIER_COLOR: Record<string, string> = { bronze: '#cd7f32', silver: '#c0c0c0', gold: '#ffd700', bloom: '#ff619c' };

function downloadReport(text: string, range: Range) {
  const blob = new Blob([text], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `bloom-report-${range}-${todayISO()}.txt`;
  a.click();
  URL.revokeObjectURL(url);
}

function buildExportText(logs: DailyLog[], cycles: PeriodCycle[], medChecks: MedicationCheck[], meds: Medication[], weights: WeightEntry[], achievements: Achievement[], range: Range): string {
  const lines: string[] = [];
  lines.push('BLOOM WELLNESS REPORT');
  lines.push(`Range: ${range.charAt(0).toUpperCase() + range.slice(1)} Summary`);
  lines.push(`Generated: ${new Date().toLocaleDateString()}`);
  lines.push('');
  lines.push('=== HYDRATION ===');
  lines.push(`Average: ${(logs.reduce((a, l) => a + (l.hydration_glasses ?? 0), 0) / Math.max(1, logs.length)).toFixed(1)} glasses/day`);
  lines.push(`Days at goal: ${logs.filter((l) => (l.hydration_glasses ?? 0) >= TARGETS.hydration_glasses).length}/${logs.length}`);
  lines.push('');
  lines.push('=== PROTEIN ===');
  lines.push(`Average: ${Math.round(logs.reduce((a, l) => a + (l.protein_g ?? 0), 0) / Math.max(1, logs.length))}g/day`);
  lines.push('');
  lines.push('=== FIBRE ===');
  lines.push(`Average: ${Math.round(logs.reduce((a, l) => a + (l.fibre_g ?? 0), 0) / Math.max(1, logs.length))}g/day`);
  lines.push('');
  lines.push('=== MOVEMENT ===');
  lines.push(`Average: ${Math.round(logs.reduce((a, l) => a + totalActivityMinutes(l), 0) / Math.max(1, logs.length))} min/day`);
  lines.push('');
  lines.push('=== SLEEP ===');
  lines.push(`Average: ${(logs.reduce((a, l) => a + (l.sleep_hours ?? 0), 0) / Math.max(1, logs.length)).toFixed(1)} hrs/night`);
  lines.push('');
  lines.push('=== MOOD ===');
  const moods = logs.filter((l) => l.mood).map((l) => l.mood!);
  const moodCounts: Record<string, number> = {};
  moods.forEach((m) => { moodCounts[m] = (moodCounts[m] || 0) + 1; });
  lines.push(`Check-ins: ${moods.length}`);
  Object.entries(moodCounts).forEach(([m, c]) => { lines.push(`  ${m}: ${c}x`); });
  lines.push('');
  lines.push('=== WEIGHT ===');
  if (weights.length > 0) {
    lines.push(`Current: ${weights[0].weight_kg}kg`);
    lines.push(`Entries: ${weights.length}`);
    if (weights.length > 1) {
      const start = weights[weights.length - 1].weight_kg;
      const end = weights[0].weight_kg;
      lines.push(`Change: ${(end - start).toFixed(1)}kg`);
    }
  } else { lines.push('No weight logged'); }
  lines.push('');
  lines.push('=== CALORIES ===');
  const avgConsumed = Math.round(logs.reduce((a, l) => a + (l.calories_consumed ?? 0), 0) / Math.max(1, logs.length));
  const avgBurned = Math.round(logs.reduce((a, l) => a + (l.calories_burned ?? 0), 0) / Math.max(1, logs.length));
  lines.push(`Avg consumed: ${avgConsumed} kcal/day`);
  lines.push(`Avg burned: ${avgBurned} kcal/day`);
  lines.push('');
  lines.push('=== CYCLE ===');
  if (cycles.length > 0) {
    lines.push(`Cycles logged: ${cycles.length}`);
    lines.push(`Last period: ${cycles[0].start_date}`);
  } else { lines.push('No cycles logged'); }
  lines.push('');
  lines.push('=== ACHIEVEMENTS ===');
  lines.push(`Unlocked: ${achievements.length}/${ACHIEVEMENTS.length}`);
  achievements.forEach((a) => {
    const def = ACHIEVEMENTS.find((d) => d.id === a.achievement_id);
    if (def) lines.push(`  ${def.emoji} ${def.title} — ${def.desc}`);
  });
  lines.push('');
  lines.push('=== PERSONALISED SUMMARY ===');
  lines.push(generateInsight(logs, range));
  lines.push('');
  lines.push('=== CLOSING MESSAGE ===');
  lines.push('Every day you show up is a vote for your future self. Bloom celebrates you, exactly as you are.');
  lines.push('');
  lines.push('---');
  lines.push('This report is for personal wellness tracking and is not medical advice.');
  return lines.join('\n');
}

function generateInsight(logs: DailyLog[], range: Range): string {
  if (logs.length === 0) return 'Start logging to see personalised insights.';
  const avgSleep = logs.reduce((a, l) => a + (l.sleep_hours ?? 0), 0) / logs.length;
  const avgHydration = logs.reduce((a, l) => a + (l.hydration_glasses ?? 0), 0) / logs.length;
  const moveDays = logs.filter((l) => totalActivityMinutes(l) > 0).length;
  if (avgSleep >= 7) return `Your sleep averaged ${avgSleep.toFixed(1)} hours this ${range} — beautifully restful.`;
  if (moveDays >= logs.length * 0.7) return `You moved on ${moveDays} of ${logs.length} days — your body is thriving.`;
  if (avgHydration >= TARGETS.hydration_glasses) return `You averaged ${avgHydration.toFixed(1)} glasses of water daily — well hydrated!`;
  if (moveDays > 0) return `You moved on ${moveDays} day${moveDays === 1 ? '' : 's'} this ${range}. Every step counts.`;
  return `You logged ${logs.length} day${logs.length === 1 ? '' : 's'} this ${range}. Each log is a step forward.`;
}

function hydrationInsight(logs: DailyLog[]): string {
  const avg = logs.reduce((a, l) => a + (l.hydration_glasses ?? 0), 0) / Math.max(1, logs.length);
  const hits = logs.filter((l) => (l.hydration_glasses ?? 0) >= TARGETS.hydration_glasses).length;
  if (avg >= TARGETS.hydration_glasses) return `You consistently drink ${avg.toFixed(1)} glasses — beautifully hydrated.`;
  return `You hit your hydration goal on ${hits} of ${logs.length} days. Every glass counts.`;
}
function proteinInsight(logs: DailyLog[]): string {
  const avg = logs.reduce((a, l) => a + (l.protein_g ?? 0), 0) / Math.max(1, logs.length);
  if (avg >= 75) return `Your protein intake averages ${Math.round(avg)}g — supporting your hormones well.`;
  return `Adding protein to breakfast could help reduce cravings through the day.`;
}
function fibreInsight(logs: DailyLog[]): string {
  const avg = logs.reduce((a, l) => a + (l.fibre_g ?? 0), 0) / Math.max(1, logs.length);
  if (avg >= 25) return `Your fibre intake supports gut health and hormone balance.`;
  return `Try adding one serving of lentils or oats to boost your fibre.`;
}
function movementInsight(logs: DailyLog[]): string {
  const days = logs.filter((l) => totalActivityMinutes(l) > 0).length;
  if (days >= logs.length * 0.7) return `You moved on ${days} days — your consistency is building something real.`;
  return `A 10-minute walk after a meal would gently support your blood sugar.`;
}
function sleepInsight(logs: DailyLog[]): string {
  const avg = logs.reduce((a, l) => a + (l.sleep_hours ?? 0), 0) / Math.max(1, logs.length);
  if (avg >= 7) return `Your sleep is becoming more consistent — averaging ${avg.toFixed(1)}h.`;
  return `An earlier bedtime by even 15 minutes could improve your energy.`;
}

function GoalBar({ label, value, total, color, suffix }: { label: string; value: number; total: number; color: string; suffix?: string }) {
  const p = total ? Math.round((value / total) * 100) : 0;
  return (
    <div>
      <div className="flex justify-between text-xs mb-1">
        <span className="text-soft">{label}</span>
        <span className="font-semibold">{value}{suffix ?? `/${total}`}</span>
      </div>
      <div className="h-2.5 rounded-full bg-[rgb(var(--border) / 0.5)] overflow-hidden">
        <div className="h-full rounded-full transition-all duration-700" style={{ width: `${p}%`, background: color }} />
      </div>
    </div>
  );
}

// Unified movement report: every number comes from the recomputed daily
// aggregates (which are rebuilt from activity sessions), so walking, strength
// and other activities never double-count against each other.
function MovementBreakdownCard({ logs }: { logs: DailyLog[] }) {
  const walkingDays = logs.filter((l) => (l.steps ?? 0) > 0 || (l.walking_minutes ?? 0) > 0).length;
  const strengthDays = logs.filter((l) => (l.strength_minutes ?? 0) > 0).length;
  const activeDays = logs.filter((l) => (l.activity_minutes ?? 0) > 0 || (l.strength_minutes ?? 0) > 0 || (l.walking_minutes ?? 0) > 0 || (l.steps ?? 0) > 0).length;
  const totalWalkingMins = logs.reduce((a, l) => a + (l.walking_minutes ?? 0), 0);
  const totalStrengthMins = logs.reduce((a, l) => a + (l.strength_minutes ?? 0), 0);
  const totalOtherMins = logs.reduce((a, l) => a + (l.activity_minutes ?? 0), 0);
  const totalCalories = logs.reduce((a, l) => a + (l.calories_burned ?? 0), 0);
  const totalSteps = logs.reduce((a, l) => a + (l.steps ?? 0), 0);

  return (
    <Card>
      <div className="flex items-center gap-2 mb-3">
        <Activity size={16} style={{ color: '#ff7335' }} />
        <p className="font-semibold text-sm">Movement summary</p>
      </div>
      <div className="grid grid-cols-3 gap-3 mb-4">
        <TrendStat label="Walking days" value={`${walkingDays}`} />
        <TrendStat label="Strength days" value={`${strengthDays}`} />
        <TrendStat label="Active days" value={`${activeDays}`} />
      </div>
      <div className="space-y-2">
        <GoalBar label={`Walking — ${totalWalkingMins} min${totalSteps ? ` · ${totalSteps.toLocaleString()} steps` : ''}`} value={walkingDays} total={logs.length} color="#4fc397" />
        <GoalBar label={`Strength — ${totalStrengthMins} min`} value={strengthDays} total={logs.length} color="#7855e6" />
        <GoalBar label={`Other activity — ${Math.max(0, totalOtherMins)} min`} value={activeDays} total={logs.length} color="#ff7335" />
      </div>
      <div className="mt-3 pt-3 border-t border-soft flex items-start gap-2">
        <Sparkles size={12} style={{ color: 'rgb(var(--accent))' }} className="shrink-0 mt-0.5" />
        <p className="text-xs text-soft">
          Estimated calories burned this period: {totalCalories > 0 ? `≈ ${totalCalories.toLocaleString()} kcal` : 'log an activity to see this'}.
          Activities you log in different categories never count twice.
        </p>
      </div>
    </Card>
  );
}

function TrendStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-[rgb(var(--surface-2))] p-3 text-center">
      <p className="font-display text-base font-bold">{value}</p>
      <p className="text-[10px] text-soft mt-0.5">{label}</p>
    </div>
  );
}
