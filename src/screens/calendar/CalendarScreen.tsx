import { useEffect, useMemo, useState, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useNav } from '@/context/NavContext';
import { fetchLogsRange, fetchCycles } from '@/lib/api';
import type { DailyLog, PeriodCycle } from '@/lib/types';
import { Card } from '@/components/ui/Card';
import { ErrorState } from '@/components/ui/Feedback';
import { ArrowLeft, ChevronLeft, ChevronRight, Droplets, Activity, Moon, HeartPulse } from 'lucide-react';
import { isoDate, addDays, dateFromISO, computeHealthScore, todayISO, prettyDate, dayLabel, totalActivityMinutes } from '@/lib/utils';
import { cn } from '@/lib/cn';

export function CalendarScreen() {
  const { user } = useAuth();
  const { back } = useNav();
  const [cursor, setCursor] = useState(() => { const d = new Date(); d.setDate(1); return d; });
  const [logs, setLogs] = useState<DailyLog[]>([]);
  const [cycles, setCycles] = useState<PeriodCycle[]>([]);
  const [selected, setSelected] = useState<string>(todayISO());
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const monthStart = new Date(year, month, 1);
  const monthEnd = new Date(year, month + 1, 0);

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setLoadError(false);
    try {
      const start = new Date(year, month, 1);
      const end = new Date(year, month + 1, 0);
      const [l, c] = await Promise.all([
        fetchLogsRange(user.id, isoDate(start), isoDate(end)),
        fetchCycles(user.id),
      ]);
      setLogs(l);
      setCycles(c);
    } catch (e) {
      console.error('calendar load error', e);
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, [user, year, month]);

  useEffect(() => {
    load();
  }, [load]);

  const logMap = useMemo(() => {
    const m: Record<string, DailyLog> = {};
    logs.forEach((l) => { m[l.log_date] = l; });
    return m;
  }, [logs]);

  const periodDays = useMemo(() => {
    const days = new Set<string>();
    cycles.forEach((c) => {
      if (c.end_date) {
        let d = dateFromISO(c.start_date);
        const end = dateFromISO(c.end_date);
        while (d <= end) { days.add(isoDate(d)); d = addDays(d, 1); }
      } else {
        days.add(c.start_date);
      }
    });
    return days;
  }, [cycles]);

  // Build calendar grid (start Sunday)
  const firstWeekday = monthStart.getDay();
  const daysInMonth = monthEnd.getDate();
  const cells: (string | null)[] = [];
  for (let i = 0; i < firstWeekday; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(isoDate(new Date(year, month, d)));
  while (cells.length % 7 !== 0) cells.push(null);

  const selectedLog = logMap[selected];
  const today = todayISO();

  return (
    <div className="px-5 pt-6 pb-28 max-w-2xl mx-auto">
      <div className="flex items-center gap-3 mb-5">
        <button onClick={back} aria-label="Back" className="tap-target rounded-full p-2 hover:bg-[rgb(var(--bg-soft))] transition"><ArrowLeft size={22} /></button>
        <h1 className="font-display text-2xl font-semibold tracking-tight">Calendar</h1>
      </div>

      {loadError ? (
        <ErrorState onRetry={load} />
      ) : (
        <>
          <Card className="mb-4">
            <div className="flex items-center justify-between mb-4">
              <button onClick={() => setCursor(new Date(year, month - 1, 1))} aria-label="Previous month" className="tap-target grid place-items-center h-9 w-9 rounded-xl btn-ghost"><ChevronLeft size={18} /></button>
              <p className="font-display text-lg font-semibold">{cursor.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</p>
              <button onClick={() => setCursor(new Date(year, month + 1, 1))} aria-label="Next month" className="tap-target grid place-items-center h-9 w-9 rounded-xl btn-ghost"><ChevronRight size={18} /></button>
            </div>

            <div className="grid grid-cols-7 gap-1 mb-1.5">
              {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => <div key={i} className="text-center text-[11px] font-semibold text-faint">{d}</div>)}
            </div>
            <div className="grid grid-cols-7 gap-1">
              {cells.map((iso, i) => {
                if (!iso) return <div key={i} />;
                const dayNum = dateFromISO(iso).getDate();
                const log = logMap[iso];
                const score = log ? computeHealthScore(log) : 0;
                const isPeriod = periodDays.has(iso);
                const isToday = iso === today;
                const isSelected = iso === selected;
                const hasData = !!log;
                return (
                  <button
                    key={iso}
                    onClick={() => setSelected(iso)}
                    className={cn(
                      'relative aspect-square rounded-xl flex flex-col items-center justify-center transition-all text-sm',
                      isSelected ? 'gradient-bloom text-white shadow-soft' : hasData ? 'bg-[rgb(var(--surface-2))]' : 'hover:bg-[rgb(var(--bg-soft))]',
                    )}
                  >
                    <span className={cn('font-semibold', isToday && !isSelected && 'text-[rgb(var(--primary))]')}>{dayNum}</span>
                    <div className="flex gap-0.5 mt-0.5 absolute bottom-1">
                      {hasData && !isSelected && <span className="h-1 w-1 rounded-full" style={{ background: score >= 60 ? 'rgb(var(--success))' : 'rgb(var(--primary))' }} />}
                      {isPeriod && !isSelected && <span className="h-1 w-1 rounded-full" style={{ background: 'rgb(var(--primary))' }} />}
                    </div>
                  </button>
                );
              })}
            </div>
          </Card>

          {/* Legend */}
          <div className="flex items-center gap-4 text-xs text-soft mb-4 px-1">
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-mint-500" style={{ background: 'rgb(var(--success))' }} /> Logged</span>
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full" style={{ background: 'rgb(var(--primary))' }} /> Period</span>
          </div>

          {/* Selected day detail */}
          <Card>
            <p className="font-semibold text-sm mb-1">{prettyDate(selected)}</p>
            <p className="text-xs text-faint mb-3">{dayLabel(selected)}</p>
            {loading ? (
              <div className="skeleton h-24 rounded-2xl" />
            ) : selectedLog ? (
              <div>
                <div className="flex items-center gap-3 mb-3">
                  <div className="grid place-items-center h-12 w-12 rounded-2xl gradient-bloom text-white font-display text-lg font-bold">{computeHealthScore(selectedLog)}</div>
                  <div>
                    <p className="font-semibold text-sm">Bloom score</p>
                    <p className="text-xs text-soft">{selectedLog.mood ? `Mood: ${selectedLog.mood}` : 'Mood not logged'}</p>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <DayMetric icon={<Droplets size={14} />} tone="#2bab7c" value={`${selectedLog.hydration_glasses ?? 0}`} label="glasses" />
                  <DayMetric icon={<Activity size={14} />} tone="#ff7335" value={`${totalActivityMinutes(selectedLog)}`} label="min" />
                  <DayMetric icon={<Moon size={14} />} tone="#603fbd" value={`${selectedLog.sleep_hours ?? '—'}`} label="hrs" />
                </div>
                {selectedLog.mood_note && <p className="text-sm text-soft mt-3 italic">“{selectedLog.mood_note}”</p>}
              </div>
            ) : periodDays.has(selected) ? (
              <div className="flex items-center gap-3 py-2">
                <HeartPulse size={20} style={{ color: 'rgb(var(--primary))' }} />
                <p className="text-sm text-soft">Period day. Be extra gentle with yourself.</p>
              </div>
            ) : (
              <p className="text-sm text-soft py-2">No logs for this day. That’s okay — not every day needs logging.</p>
            )}
          </Card>
        </>
      )}
    </div>
  );
}

function DayMetric({ icon, tone, value, label }: { icon: React.ReactNode; tone: string; value: string; label: string }) {
  return (
    <div className="rounded-2xl bg-[rgb(var(--surface-2))] p-2.5 text-center">
      <span style={{ color: tone }}>{icon}</span>
      <p className="font-semibold text-sm mt-1">{value}</p>
      <p className="text-[10px] text-faint">{label}</p>
    </div>
  );
}
