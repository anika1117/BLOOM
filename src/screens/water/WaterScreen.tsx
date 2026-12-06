import { useEffect, useMemo, useState, useRef, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useNav } from '@/context/NavContext';
import { useToast } from '@/components/ui/Toast';
import { fetchDailyLog, upsertDailyLog, fetchRecentLogs, fetchLogsRange } from '@/lib/api';
import type { DailyLog } from '@/lib/types';
import { HYDRATION_CARDS } from '@/lib/moduleData';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Sheet } from '@/components/ui/Sheet';
import { ErrorState } from '@/components/ui/Feedback';
import { ArrowLeft, Plus, Droplets, Sparkles, TrendingUp, Flame, Info } from 'lucide-react';
import { todayISO, isoDate, addDays, dayLabel, dailyPick, consecutiveDayStreak } from '@/lib/utils';
import { TARGETS } from '@/lib/constants';

const GLASS_ML = 250;

export function WaterScreen() {
  const { user, profile } = useAuth();
  const { back } = useNav();
  const { toast } = useToast();
  const [log, setLog] = useState<DailyLog | null>(null);
  const [recent, setRecent] = useState<DailyLog[]>([]);
  const [monthLogs, setMonthLogs] = useState<DailyLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [sparkles, setSparkles] = useState<{ id: number; x: number; y: number }[]>([]);
  const [customSheet, setCustomSheet] = useState(false);
  const [customMl, setCustomMl] = useState('');
  const [saving, setSaving] = useState(false);
  const sparkleId = useRef(0);

  const goalMl = profile?.hydration_goal_ml ?? TARGETS.hydration_ml;
  const unit = profile?.hydration_unit ?? 'glasses';

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setLoadError(false);
    try {
      const monthEnd = new Date();
      const monthStart = addDays(monthEnd, -29);
      const [l, r, ml] = await Promise.all([
        fetchDailyLog(user.id),
        fetchRecentLogs(user.id, 7),
        fetchLogsRange(user.id, isoDate(monthStart), isoDate(monthEnd)),
      ]);
      setLog(l);
      setRecent(r);
      setMonthLogs(ml);
    } catch (e) {
      console.error('water load error', e);
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    load();
  }, [load]);

  const currentMl = log?.hydration_ml ?? 0;
  const fillPct = Math.min(100, (currentMl / goalMl) * 100);
  const remainingMl = Math.max(0, goalMl - currentMl);
  const goalReached = currentMl >= goalMl;

  const todayCard = useMemo(() => dailyPick(HYDRATION_CARDS, 'hydration'), []);

  // Streak: consecutive local calendar days hitting hydration goal
  const streak = useMemo(() => {
    return consecutiveDayStreak(recent, (l) => (l.hydration_ml ?? 0) >= goalMl, { allowTodayPending: true });
  }, [recent, goalMl]);

  // Trends
  const weekAvg = recent.length ? Math.round(recent.reduce((a, l) => a + (l.hydration_ml ?? 0), 0) / recent.length) : 0;
  const monthAvg = monthLogs.length ? Math.round(monthLogs.reduce((a, l) => a + (l.hydration_ml ?? 0), 0) / monthLogs.length) : 0;
  const yearAvg = monthAvg; // approximate from last 30 days
  const weekHitDays = recent.filter((l) => (l.hydration_ml ?? 0) >= goalMl).length;

  function fmtDisplay(ml: number): string {
    if (unit === 'litres') return `${(ml / 1000).toFixed(1)}L`;
    if (unit === 'ml') return `${ml}ml`;
    // glasses are a presentation conversion from the stored ml (250ml = 1 glass)
    const glasses = ml / GLASS_ML;
    return `${Number.isInteger(glasses) ? glasses : glasses.toFixed(1)} glasses`;
  }

  async function addWater(ml: number) {
    if (!user || saving || ml <= 0) return;
    setSaving(true);
    try {
      const newMl = currentMl + ml;
      // glasses always derived from ml — never stored independently
      const newGlasses = newMl / GLASS_ML;
      const wasReached = currentMl >= goalMl;
      const nowReached = newMl >= goalMl;
      const updated = await upsertDailyLog(user.id, todayISO(), { hydration_ml: newMl, hydration_glasses: newGlasses });
      if (!updated) throw new Error('save failed');
      setLog(updated);
      const id = sparkleId.current++;
      setSparkles((s) => [...s, { id, x: 50 + (Math.random() - 0.5) * 30, y: 50 - fillPct * 0.5 + (Math.random() - 0.5) * 20 }]);
      setTimeout(() => setSparkles((s) => s.filter((sp) => sp.id !== id)), 800);
      if (nowReached && !wasReached) {
        toast(`Hydration goal reached — beautifully done 🌸 (${fmtDisplay(newMl)} logged)`, 'success');
      } else {
        toast(`${fmtDisplay(ml)} added — ${fmtDisplay(newMl)} logged today`, 'success');
      }
    } catch (e) {
      console.error(e);
      toast('Could not save — your amount is kept, please try again', 'error');
    } finally {
      setSaving(false);
    }
  }

  async function addCustom() {
    const ml = Math.round(Number(customMl));
    if (!ml || ml <= 0) {
      toast('Please enter a positive amount in millilitres', 'error');
      return;
    }
    await addWater(ml);
    setCustomMl('');
    setCustomSheet(false);
  }

  if (loading) {
    return <div className="px-5 py-6 space-y-4"><div className="skeleton h-96 rounded-3xl" /></div>;
  }
  if (loadError) {
    return (
      <div className="px-5 pt-6 pb-28 max-w-2xl mx-auto">
        <div className="flex items-center gap-3 mb-5">
          <button onClick={back} aria-label="Back" className="tap-target rounded-full p-2 hover:bg-[rgb(var(--bg-soft))] transition"><ArrowLeft size={22} /></button>
          <h1 className="font-display text-2xl font-semibold tracking-tight">Hydration</h1>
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
          <h1 className="font-display text-2xl font-semibold tracking-tight">Hydration</h1>
        </div>
        {streak > 0 && (
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full" style={{ background: 'rgb(79 195 151 / 0.12)' }}>
            <Flame size={15} style={{ color: '#2bab7c' }} />
            <span className="text-sm font-bold" style={{ color: '#2bab7c' }}>{streak}</span>
          </div>
        )}
      </div>

      {/* The animated glass */}
      <Card className="relative overflow-hidden mb-4">
        <div className={'absolute inset-0 transition-opacity duration-700 ' + (goalReached ? 'opacity-100' : 'opacity-0')} style={{ background: 'radial-gradient(circle at 50% 40%, rgba(79,195,151,0.15), transparent 70%)' }} />
        <div className="relative flex flex-col items-center py-6">
          <WaterGlass fillPct={fillPct} goalReached={goalReached} sparkles={sparkles} />
          <div className="text-center mt-6">
            <p className="font-display text-3xl font-bold">{fmtDisplay(currentMl)}</p>
            <p className="text-sm text-soft mt-1">
              {goalReached ? 'Goal reached — you’re well watered 🌸' : `${fmtDisplay(remainingMl)} to reach ${fmtDisplay(goalMl)}`}
            </p>
          </div>
        </div>
      </Card>

      {/* Logging buttons */}
      <div className="grid grid-cols-3 gap-2.5 mb-4">
        <Button variant="ghost" disabled={saving} onClick={() => addWater(GLASS_ML)} className="!py-3 flex-col !text-sm">
          <Droplets size={18} className="mb-1" style={{ color: '#4fc397' }} /> +1 Glass
        </Button>
        <Button variant="ghost" disabled={saving} onClick={() => addWater(250)} className="!py-3 flex-col !text-sm">
          <span className="text-lg mb-0.5">🥤</span> +250ml
        </Button>
        <Button variant="ghost" disabled={saving} onClick={() => setCustomSheet(true)} className="!py-3 flex-col !text-sm">
          <Plus size={18} className="mb-1" /> Custom
        </Button>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        <Card className="p-4">
          <p className="text-xs text-faint font-semibold uppercase tracking-wide">Today’s intake</p>
          <p className="font-display text-2xl font-bold mt-1">{fmtDisplay(currentMl)}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-faint font-semibold uppercase tracking-wide">Daily goal</p>
          <p className="font-display text-2xl font-bold mt-1">{fmtDisplay(goalMl)}</p>
        </Card>
      </div>

      {/* Trends */}
      <Card className="mb-4">
        <div className="flex items-center gap-2 mb-4">
          <TrendingUp size={18} style={{ color: '#4fc397' }} />
          <p className="font-semibold text-sm">Hydration trends</p>
        </div>
        <div className="space-y-3">
          <TrendRow label="Weekly average" value={fmtDisplay(weekAvg)} sub={`${weekHitDays}/7 days at goal`} />
          <TrendRow label="Monthly average" value={fmtDisplay(monthAvg)} sub={`${monthLogs.length} days logged`} />
          <TrendRow label="30-day average" value={fmtDisplay(yearAvg)} sub={`${monthLogs.length} days logged`} />
        </div>
        {/* mini bar chart */}
        <div className="flex items-end justify-between gap-1 h-20 mt-4">
          {recent.slice().reverse().map((l, i) => {
            const p = Math.min(100, ((l.hydration_ml ?? 0) / goalMl) * 100);
            const hit = (l.hydration_ml ?? 0) >= goalMl;
            return (
              <div key={l.id || i} className="flex-1 flex flex-col items-center gap-1">
                <div className="w-full h-full flex items-end">
                  <div className="w-full rounded-t-md transition-all duration-700" style={{ height: `${Math.max(4, p)}%`, background: hit ? 'linear-gradient(180deg, #82dab8, #2bab7c)' : 'rgb(79 195 151 / 0.3)' }} />
                </div>
                <span className="text-[9px] text-faint">{dayLabel(l.log_date).slice(0, 1)}</span>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Hydration streak card */}
      <Card className="mb-4 flex items-center gap-4">
        <div className="grid place-items-center h-14 w-14 rounded-2xl" style={{ background: 'rgb(79 195 151 / 0.15)' }}>
          <Flame size={24} style={{ color: '#2bab7c' }} />
        </div>
        <div>
          <p className="font-semibold text-sm">Hydration streak</p>
          <p className="text-sm text-soft">{streak > 0 ? `${streak} day${streak === 1 ? '' : 's'} of hitting your goal` : 'Hit your goal today to start a streak'}</p>
        </div>
      </Card>

      {/* Educational card */}
      <Card className="bg-gradient-to-br from-[rgb(var(--surface))] to-[rgb(var(--surface-2))]">
        <div className="flex items-center gap-2 mb-2">
          <Sparkles size={16} style={{ color: 'rgb(var(--accent))' }} />
          <span className="text-xs font-semibold uppercase tracking-wide text-faint">{todayCard.type.replace(/_/g, ' ')}</span>
        </div>
        <div className="flex items-start gap-3">
          <span className="text-3xl">{todayCard.emoji}</span>
          <div>
            <p className="font-display text-base font-semibold">{todayCard.title}</p>
            <p className="text-sm text-soft mt-1">{todayCard.body}</p>
          </div>
        </div>
      </Card>

      {/* Gentle reminder */}
      {!goalReached && (
        <Card className="mt-4 p-4 flex items-center gap-3" >
          <Info size={18} style={{ color: 'rgb(var(--accent))' }} />
          <p className="text-sm text-soft">A gentle reminder to sip water. No pressure — just one glass when you’re ready.</p>
        </Card>
      )}

      {customSheet && (
        <Sheet open onClose={() => setCustomSheet(false)} title="Add custom amount">
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-2">
              {[100, 200, 250, 500, 750, 1000].map((ml) => (
                <button key={ml} onClick={() => setCustomMl(String(ml))} className="chip" aria-pressed={customMl === String(ml)}>{ml}ml</button>
              ))}
            </div>
            <label className="block">
              <span className="text-sm font-semibold">Amount in millilitres</span>
              <input className="input mt-1.5" type="number" inputMode="numeric" min={1} placeholder="e.g. 375 — any amount works" value={customMl} onChange={(e) => setCustomMl(e.target.value)} />
              <span className="text-xs text-faint mt-1 block">
                {customMl && Number(customMl) > 0
                  ? `= ${(Number(customMl) / GLASS_ML).toFixed(1)} glass-equivalents · will be stored as ${Math.round(Number(customMl))} ml`
                  : 'Enter any positive amount — presets are just shortcuts.'}
              </span>
            </label>
            <Button fullWidth onClick={addCustom} disabled={!customMl || Number(customMl) <= 0 || saving}>
              <Plus size={18} /> {saving ? 'Adding…' : customMl && Number(customMl) > 0 ? `Add ${Math.round(Number(customMl))}ml` : 'Add water'}
            </Button>
          </div>
        </Sheet>
      )}
    </div>
  );
}

// ---------- The animated SVG water glass ----------
function WaterGlass({ fillPct, goalReached, sparkles }: { fillPct: number; goalReached: boolean; sparkles: { id: number; x: number; y: number }[] }) {
  const waterHeight = Math.min(100, Math.max(0, fillPct));

  return (
    <div className="relative" style={{ width: 140, height: 200 }}>
      {/* Glow ring when goal reached */}
      {goalReached && (
        <div className="absolute inset-0 rounded-3xl animate-water-glow" style={{ background: 'radial-gradient(circle, rgba(79,195,151,0.2), transparent 70%)', filter: 'blur(20px)' }} />
      )}

      <svg viewBox="0 0 140 200" className="relative" style={{ filter: goalReached ? 'drop-shadow(0 0 16px rgba(79,195,151,0.5))' : 'none', transition: 'filter 0.7s ease' }}>
        <defs>
          <linearGradient id="waterGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#82dab8" />
            <stop offset="100%" stopColor="#2bab7c" />
          </linearGradient>
          <clipPath id="glassClip">
            <path d="M 25 15 L 115 15 L 108 185 Q 108 192 100 192 L 40 192 Q 32 192 32 185 Z" />
          </clipPath>
        </defs>

        {/* Glass outline */}
        <path d="M 25 15 L 115 15 L 108 185 Q 108 192 100 192 L 40 192 Q 32 192 32 185 Z"
          fill="rgb(var(--surface-2))" fillOpacity="0.4"
          stroke="rgb(var(--border))" strokeWidth="2" strokeLinejoin="round" />

        {/* Water — clipped to glass shape */}
        <g clipPath="url(#glassClip)">
          {/* Water body */}
          <rect
            x="20" y={200 - (waterHeight / 100) * 200}
            width="100" height={(waterHeight / 100) * 200}
            fill="url(#waterGrad)"
            style={{ transition: 'y 0.8s cubic-bezier(0.22,1,0.36,1), height 0.8s cubic-bezier(0.22,1,0.36,1)' }}
          />
          {/* Wave surface — two overlapping animated waves */}
          {waterHeight > 0 && (
            <g style={{ transform: `translateY(${200 - (waterHeight / 100) * 200}px)` }}>
              <path
                d="M -10 5 Q 25 -2 60 5 T 130 5 T 200 5 L 200 20 L -10 20 Z"
                fill="#82dab8" fillOpacity="0.6"
                style={{ animation: 'wave 4s linear infinite' }}
              />
              <path
                d="M -10 8 Q 35 2 70 8 T 140 8 T 210 8 L 210 25 L -10 25 Z"
                fill="#4fc397" fillOpacity="0.4"
                style={{ animation: 'wave 5s linear infinite reverse' }}
              />
            </g>
          )}
          {/* Bubbles */}
          {waterHeight > 10 && [0, 1, 2].map((i) => (
            <circle
              key={i}
              cx={50 + i * 22} cy={170}
              r={3 + i}
              fill="white" fillOpacity="0.3"
              style={{ animation: `bubble-rise ${2 + i * 0.5}s ease-in ${i * 0.7}s infinite` }}
            />
          ))}
        </g>

        {/* Glass shine */}
        <path d="M 35 25 L 42 25 L 38 180 L 34 180 Z" fill="white" fillOpacity="0.15" />
      </svg>

      {/* Sparkles overlay */}
      {sparkles.map((s) => (
        <div key={s.id} className="absolute pointer-events-none animate-sparkle" style={{ left: `${s.x}%`, top: `${s.y}%`, transform: 'translate(-50%, -50%)' }}>
          <Sparkles size={24} style={{ color: '#82dab8' }} />
        </div>
      ))}
    </div>
  );
}

function TrendRow({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="flex items-center justify-between">
      <div>
        <p className="text-sm font-medium">{label}</p>
        <p className="text-xs text-faint">{sub}</p>
      </div>
      <p className="font-display text-lg font-bold">{value}</p>
    </div>
  );
}
