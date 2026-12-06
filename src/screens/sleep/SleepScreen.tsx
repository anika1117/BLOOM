import { useEffect, useMemo, useState, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useNav } from '@/context/NavContext';
import { useToast } from '@/components/ui/Toast';
import { fetchDailyLog, upsertDailyLog, fetchRecentLogs, fetchLogsRange } from '@/lib/api';
import type { DailyLog } from '@/lib/types';
import { SLEEP_CARDS } from '@/lib/moduleData';
import { Card } from '@/components/ui/Card';
import { ErrorState } from '@/components/ui/Feedback';
import { ArrowLeft, Moon, Plus, Minus, TrendingUp, Flame, Sparkles, Sunset, Sun } from 'lucide-react';
import { todayISO, dayLabel, isoDate, addDays, dailyPick, consecutiveDayStreak } from '@/lib/utils';
import { cn } from '@/lib/cn';

const SLEEP_TARGET = 8;
const QUALITIES = ['Poor', 'Fair', 'Okay', 'Good', 'Great', 'Restful'];

export function SleepScreen() {
  const { user } = useAuth();
  const { back } = useNav();
  const { toast } = useToast();
  const [log, setLog] = useState<DailyLog | null>(null);
  const [recent, setRecent] = useState<DailyLog[]>([]);
  const [monthLogs, setMonthLogs] = useState<DailyLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [activeTab, setActiveTab] = useState<'today' | 'trends' | 'learn'>('today');

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setLoadError(false);
    try {
      const me = new Date();
      const ms = addDays(me, -29);
      const [l, r, ml] = await Promise.all([
        fetchDailyLog(user.id),
        fetchRecentLogs(user.id, 14),
        fetchLogsRange(user.id, isoDate(ms), isoDate(me)),
      ]);
      setLog(l);
      setRecent(r);
      setMonthLogs(ml);
    } catch (e) {
      console.error('sleep load error', e);
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    load();
  }, [load]);

  const hours = log?.sleep_hours ?? 0;
  const quality = log?.sleep_quality ?? 0;
  const bedtime = log?.bedtime ?? '';
  const wakeTime = log?.wake_time ?? '';

  const todayCard = useMemo(() => dailyPick(SLEEP_CARDS, 'sleep'), []);

  // Sleep streak: consecutive local calendar days with 7+ hours
  const streak = useMemo(() => {
    return consecutiveDayStreak(recent, (l) => (l.sleep_hours ?? 0) >= 7, { allowTodayPending: true });
  }, [recent]);

  const weekAvg = recent.slice(0, 7).length ? +(recent.slice(0, 7).reduce((a, l) => a + (l.sleep_hours ?? 0), 0) / Math.min(7, recent.length)).toFixed(1) : 0;
  const monthAvg = monthLogs.length ? +(monthLogs.reduce((a, l) => a + (l.sleep_hours ?? 0), 0) / monthLogs.length).toFixed(1) : 0;
  const weekHitDays = recent.slice(0, 7).filter((l) => (l.sleep_hours ?? 0) >= 7).length;
  const consistency = weekAvg > 0 ? Math.round(100 - (Math.abs(weekAvg - SLEEP_TARGET) / SLEEP_TARGET) * 100) : 0;

  async function save(patch: Partial<DailyLog>, msg?: string) {
    if (!user) return;
    try {
      const updated = await upsertDailyLog(user.id, todayISO(), patch);
      setLog(updated);
      if (msg) toast(msg, 'success');
    } catch (e) {
      console.error('sleep save error', e);
      toast('Could not save — please try again', 'error');
    }
  }

  function setHours(v: number) {
    save({ sleep_hours: Math.max(0, Math.min(12, v)) }, v >= 7 && hours < 7 ? 'Sleep goal reached — rest well 🌙' : undefined);
  }

  const hoursDisplay = hours > 0 ? `${hours}h` : '—';
  const restMsg = hours >= 7 ? 'Well rested 🌙' : hours > 0 ? `${(SLEEP_TARGET - hours).toFixed(1)}h short of 8h — be gentle` : 'Log your sleep to see insights';

  if (loading) return <div className="px-5 py-6 space-y-4"><div className="skeleton h-96 rounded-3xl" /></div>;
  if (loadError) {
    return (
      <div className="px-5 pt-6 pb-28 max-w-2xl mx-auto">
        <div className="flex items-center gap-3 mb-5">
          <button onClick={back} aria-label="Back" className="tap-target rounded-full p-2 hover:bg-[rgb(var(--bg-soft))] transition"><ArrowLeft size={22} /></button>
          <h1 className="font-display text-2xl font-semibold tracking-tight">Sleep</h1>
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
          <h1 className="font-display text-2xl font-semibold tracking-tight">Sleep</h1>
        </div>
        {streak > 0 && (
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full" style={{ background: 'rgb(96 63 189 / 0.12)' }}>
            <Flame size={15} style={{ color: '#603fbd' }} />
            <span className="text-sm font-bold" style={{ color: '#603fbd' }}>{streak}</span>
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="flex p-1 surface-2 rounded-2xl border border-soft gap-1 mb-5">
        {(['today', 'trends', 'learn'] as const).map((t) => (
          <button key={t} onClick={() => setActiveTab(t)} aria-pressed={activeTab === t}
            className={cn('flex-1 tap-target rounded-xl px-3 py-2 text-sm font-semibold transition-all',
              activeTab === t ? 'gradient-bloom text-white shadow-soft' : 'text-soft')}>
            {t === 'today' ? 'Last night' : t === 'trends' ? 'Trends' : 'Learn'}
          </button>
        ))}
      </div>

      {activeTab === 'today' && (
        <div className="space-y-4 animate-fade-up">
          {/* Moon hero */}
          <Card className="relative overflow-hidden">
            <div className="absolute -right-8 -top-8 h-36 w-36 rounded-full blur-3xl opacity-20" style={{ background: '#603fbd' }} />
            <div className="relative flex flex-col items-center py-6">
              <MoonSVG hours={hours} target={SLEEP_TARGET} />
              <div className="text-center mt-5">
                <p className="font-display text-3xl font-bold">{hoursDisplay}</p>
                <p className="text-sm text-soft mt-1">{restMsg}</p>
              </div>
            </div>
          </Card>

          {/* Bedtime / Wake time */}
          <div className="grid grid-cols-2 gap-3">
            <Card className="p-4">
              <div className="flex items-center gap-2 mb-2">
                <Sunset size={16} style={{ color: '#603fbd' }} />
                <span className="text-xs font-semibold uppercase tracking-wide text-faint">Bedtime</span>
              </div>
              <input type="time" value={bedtime} onChange={(e) => save({ bedtime: e.target.value })} className="input font-display text-lg font-bold" />
            </Card>
            <Card className="p-4">
              <div className="flex items-center gap-2 mb-2">
                <Sun size={16} style={{ color: '#ff7335' }} />
                <span className="text-xs font-semibold uppercase tracking-wide text-faint">Wake time</span>
              </div>
              <input type="time" value={wakeTime} onChange={(e) => save({ wake_time: e.target.value })} className="input font-display text-lg font-bold" />
            </Card>
          </div>

          {/* Sleep timeline */}
          {bedtime && wakeTime && (
            <Card>
              <p className="font-semibold text-sm mb-3">Sleep timeline</p>
              <SleepTimeline bedtime={bedtime} wakeTime={wakeTime} />
            </Card>
          )}

          {/* Hours logging */}
          <Card>
            <p className="font-semibold text-sm mb-3">Hours slept</p>
            <div className="flex items-center gap-3 mb-3">
              <button onClick={() => setHours(hours - 0.5)} disabled={hours === 0} className="tap-target grid place-items-center h-12 w-12 rounded-2xl btn-ghost"><Minus size={20} /></button>
              <input type="number" value={hours || ''} onChange={(e) => setHours(Number(e.target.value))} className="input text-center font-display text-xl font-bold" placeholder="0" step={0.5} min={0} max={12} />
              <button onClick={() => setHours(hours + 0.5)} className="tap-target grid place-items-center h-12 w-12 rounded-2xl btn-primary"><Plus size={20} /></button>
            </div>
            <input type="range" min={0} max={12} step={0.5} value={hours} onChange={(e) => setHours(Number(e.target.value))} className="w-full accent-[#603fbd]" />
            <div className="flex justify-between text-[10px] text-faint mt-1"><span>0h</span><span>8h</span><span>12h</span></div>
          </Card>

          {/* Quality */}
          <Card>
            <p className="font-semibold text-sm mb-3">Sleep quality</p>
            <div className="grid grid-cols-3 gap-2">
              {QUALITIES.map((q, i) => (
                <button key={q} onClick={() => save({ sleep_quality: i + 1 })} aria-pressed={quality === i + 1}
                  className={cn('chip py-3', quality === i + 1 && 'gradient-bloom text-white border-transparent')}>{q}</button>
              ))}
            </div>
            <p className="text-xs text-soft text-center mt-3">Even on restless nights, you showed up. That matters.</p>
          </Card>
        </div>
      )}

      {activeTab === 'trends' && (
        <div className="space-y-4 animate-fade-up">
          <Card>
            <div className="flex items-center gap-2 mb-4">
              <TrendingUp size={18} style={{ color: '#603fbd' }} />
              <p className="font-semibold text-sm">Sleep trends</p>
            </div>
            <div className="grid grid-cols-2 gap-3 mb-4">
              <MiniStat label="Weekly avg" value={`${weekAvg}h`} sub={`${weekHitDays}/7 nights at 7h or more`} />
              <MiniStat label="Monthly avg" value={`${monthAvg}h`} sub={`${monthLogs.length} nights logged`} />
            </div>
            <div className="space-y-3">
              <ConsistencyRow label="Sleep consistency" pct={consistency} />
            </div>
          </Card>

          {/* Sleep streak */}
          <Card className="flex items-center gap-4">
            <div className="grid place-items-center h-14 w-14 rounded-2xl" style={{ background: 'rgb(96 63 189 / 0.15)' }}>
              <Flame size={24} style={{ color: '#603fbd' }} />
            </div>
            <div>
              <p className="font-semibold text-sm">Sleep streak</p>
              <p className="text-sm text-soft">{streak > 0 ? `${streak} night${streak === 1 ? '' : 's'} of 7+ hours` : 'Get 7+ hours tonight to start a streak'}</p>
            </div>
          </Card>

          {/* 14-day bar chart */}
          <Card>
            <p className="font-semibold text-sm mb-4">Last 14 nights</p>
            <div className="flex items-end justify-between gap-1 h-28">
              {recent.slice(0, 14).reverse().map((l, i) => {
                const lp = Math.min(100, ((l.sleep_hours ?? 0) / SLEEP_TARGET) * 100);
                const hit = (l.sleep_hours ?? 0) >= 7;
                return (
                  <div key={l.id || i} className="flex-1 flex flex-col items-center gap-1">
                    <div className="w-full h-full flex items-end">
                      <div className="w-full rounded-t-md transition-all duration-700" style={{ height: `${Math.max(4, lp)}%`, background: hit ? 'linear-gradient(180deg, #8b6ee8, #603fbd)' : 'rgb(96 63 189 / 0.3)' }} />
                    </div>
                    <span className="text-[9px] text-faint">{dayLabel(l.log_date).slice(0, 1)}</span>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      )}

      {activeTab === 'learn' && (
        <div className="space-y-4 animate-fade-up">
          <Card className="bg-gradient-to-br from-[rgb(var(--surface))] to-[rgb(var(--surface-2))]">
            <div className="flex items-center gap-2 mb-3">
              <Sparkles size={16} style={{ color: 'rgb(var(--accent))' }} />
              <span className="text-xs font-semibold uppercase tracking-wide text-faint">{todayCard.type}</span>
            </div>
            <div className="flex items-start gap-3">
              <span className="text-3xl">{todayCard.emoji}</span>
              <div>
                <p className="font-display text-base font-semibold">{todayCard.title}</p>
                <p className="text-sm text-soft mt-1">{todayCard.body}</p>
              </div>
            </div>
          </Card>
          <p className="text-xs text-faint text-center px-4">Bloom never creates anxiety around poor sleep. Every night is a fresh start.</p>
        </div>
      )}
    </div>
  );
}

// ---------- Moon SVG ----------
function MoonSVG({ hours, target }: { hours: number; target: number }) {
  const fillPct = Math.min(100, (hours / target) * 100);
  return (
    <div className="relative" style={{ width: 140, height: 140 }}>
      <svg viewBox="0 0 140 140" width={140} height={140}>
        <defs>
          <linearGradient id="moonGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#a98dff" />
            <stop offset="100%" stopColor="#603fbd" />
          </linearGradient>
          <clipPath id="moonClip">
            <path d="M 100 20 A 50 50 0 1 0 100 120 A 40 50 0 1 1 100 20 Z" />
          </clipPath>
        </defs>
        {/* Background moon (dim) */}
        <circle cx="70" cy="70" r="50" fill="rgb(var(--surface-2))" stroke="rgb(var(--border))" strokeWidth="2" />
        {/* Filled moon */}
        <g clipPath="url(#moonClip)">
          <rect x="0" y={140 - (fillPct / 100) * 140} width="140" height={(fillPct / 100) * 140} fill="url(#moonGrad)" style={{ transition: 'y 0.8s cubic-bezier(0.22,1,0.36,1), height 0.8s cubic-bezier(0.22,1,0.36,1)' }} />
        </g>
        {/* Stars */}
        <g fill="white" opacity="0.6">
          <circle cx="25" cy="30" r="1.5" />
          <circle cx="115" cy="50" r="1" />
          <circle cx="30" cy="110" r="1" />
        </g>
      </svg>
    </div>
  );
}

// ---------- Sleep timeline ----------
function SleepTimeline({ bedtime, wakeTime }: { bedtime: string; wakeTime: string }) {
  const [bh, bm] = bedtime.split(':').map(Number);
  const [wh, wm] = wakeTime.split(':').map(Number);
  const bedMin = bh * 60 + bm;
  let wakeMin = wh * 60 + wm;
  if (wakeMin < bedMin) wakeMin += 24 * 60; // overnight
  const duration = (wakeMin - bedMin) / 60;
  const durationStr = `${Math.floor(duration)}h ${Math.round((duration % 1) * 60)}m`;
  const bedLabel12 = fmt12(bedtime);
  const wakeLabel12 = fmt12(wakeTime);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="text-center">
          <Moon size={20} style={{ color: '#603fbd' }} />
          <p className="font-display text-lg font-bold mt-1">{bedLabel12}</p>
          <p className="text-[11px] text-faint">Bedtime</p>
        </div>
        <div className="flex-1 mx-3 relative h-1.5 rounded-full bg-[rgb(var(--border) / 0.5)]">
          <div className="absolute inset-0 rounded-full" style={{ background: 'linear-gradient(90deg, #603fbd, #a98dff, #ff7335)' }} />
        </div>
        <div className="text-center">
          <Sun size={20} style={{ color: '#ff7335' }} />
          <p className="font-display text-lg font-bold mt-1">{wakeLabel12}</p>
          <p className="text-[11px] text-faint">Wake</p>
        </div>
      </div>
      <div className="text-center">
        <span className="font-display text-2xl font-bold" style={{ color: '#603fbd' }}>{durationStr}</span>
        <p className="text-xs text-soft mt-0.5">Time in bed {duration >= 7 ? '— beautiful rest 🌙' : '— a little short, be gentle with yourself'}</p>
      </div>
    </div>
  );
}

function fmt12(time: string): string {
  const [h, m] = time.split(':').map(Number);
  const ampm = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 || 12;
  return `${h12}:${String(m).padStart(2, '0')} ${ampm}`;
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

function ConsistencyRow({ label, pct: p }: { label: string; pct: number }) {
  return (
    <div>
      <div className="flex justify-between text-xs mb-1">
        <span className="text-soft">{label}</span>
        <span className="font-semibold">{p}%</span>
      </div>
      <div className="h-2.5 rounded-full bg-[rgb(var(--border) / 0.5)] overflow-hidden">
        <div className="h-full rounded-full transition-all duration-700" style={{ width: `${p}%`, background: 'linear-gradient(90deg, #603fbd, #a98dff)' }} />
      </div>
    </div>
  );
}
