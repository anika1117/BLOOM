import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useNav } from '@/context/NavContext';
import { useToast } from '@/components/ui/Toast';
import { fetchCycles, addCycle, updateCycle, deleteCycle } from '@/lib/api';
import type { PeriodCycle } from '@/lib/types';
import { MOODS } from '@/lib/constants';
import { CYCLE_INSIGHTS } from '@/lib/moduleData';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Sheet } from '@/components/ui/Sheet';
import { EmptyState, ErrorState } from '@/components/ui/Feedback';
import { ProgressRing } from '@/components/ui/ProgressRing';
import { ArrowLeft, Plus, HeartPulse, Trash2, Edit3, Flower2, Sparkles, ChevronLeft, ChevronRight, Info } from 'lucide-react';
import { daysUntilPeriod, cycleDayNumber, phaseFor, shortDate, daysBetween, todayISO, isoDate, dateFromISO, addDays, dailyPick, avgCycleLength } from '@/lib/utils';
import { cn } from '@/lib/cn';

const FLOW_OPTIONS = ['Light', 'Medium', 'Heavy', 'Spotting'];
const PAIN_OPTIONS = ['None', 'Mild', 'Moderate', 'Severe'];
const DISCHARGE_OPTIONS = ['Dry', 'Sticky', 'Creamy', 'Watery', 'Egg-white'];
const CYCLE_SYMPTOMS = ['Cramps', 'Headache', 'Bloating', 'Fatigue', 'Mood swings', 'Backache', 'Cravings', 'Tender breasts', 'Acne', 'Nausea'];

export function CycleScreen() {
  const { user, profile } = useAuth();
  const { back } = useNav();
  const { toast } = useToast();
  const [cycles, setCycles] = useState<PeriodCycle[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [sheet, setSheet] = useState<null | { mode: 'add' | 'edit'; cycle?: PeriodCycle; prefillDate?: string }>(null);
  const [activeTab, setActiveTab] = useState<'calendar' | 'insights'>('calendar');
  const [calMonth, setCalMonth] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setLoadError(false);
    try {
      setCycles(await fetchCycles(user.id));
    } catch (e) {
      console.error('cycle load error', e);
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => { void load(); }, [load]);

  const computed = avgCycleLength(cycles.map((c) => ({ start_date: c.start_date })));
  const cycleLen = computed ?? profile?.cycle_length_days ?? 28;
  const last = cycles[0];
  const cd = cycleDayNumber(last?.start_date ?? null, cycleLen);
  const du = daysUntilPeriod(last?.start_date ?? null, cycleLen);
  const phase = phaseFor(cd, cycleLen);
  const dailyInsight = useMemo(() => dailyPick(CYCLE_INSIGHTS, 'cycle'), []);

  // Predicted ovulation: cycle day 14 (or cycleLen - 14)
  const ovulationDay = cycleLen - 14;
  const ovulationDate = last ? addDays(dateFromISO(last.start_date), ovulationDay - 1) : null;
  const nextPeriodDate = last ? addDays(dateFromISO(last.start_date), cycleLen) : null;

  // cycle history with computed lengths
  const history = cycles.map((c, i) => {
    const next = cycles[i - 1];
    const length = next ? daysBetween(c.start_date, next.start_date) : null;
    const duration = c.end_date ? daysBetween(c.start_date, c.end_date) + 1 : null;
    return { ...c, length, duration };
  });

  // Average cycle length from history
  const cycleLengths = history.filter((h) => h.length).map((h) => h.length!) as number[];
  const isIrregular = cycleLengths.length >= 2 && (Math.max(...cycleLengths) - Math.min(...cycleLengths) > 7);

  async function save(data: Partial<PeriodCycle>, id?: string) {
    if (!user) return;
    try {
      if (id) await updateCycle(id, data);
      else await addCycle(user.id, data);
      setCycles(await fetchCycles(user.id));
      toast(id ? 'Period updated' : 'Period logged 🌸', 'success');
      setSheet(null);
    } catch (e) {
      console.error(e);
      toast('Could not save — try again', 'error');
    }
  }

  async function remove(id: string) {
    if (!user) return;
    try {
      await deleteCycle(id);
      setCycles(await fetchCycles(user.id));
      toast('Entry removed', 'info');
    } catch { toast('Could not remove', 'error'); }
  }

  // Calendar helpers
  const periodDates = useMemo(() => {
    const set = new Set<string>();
    cycles.forEach((c) => {
      const start = dateFromISO(c.start_date);
      const end = c.end_date ? dateFromISO(c.end_date) : start;
      let d = start;
      while (d <= end) { set.add(isoDate(d)); d = addDays(d, 1); }
    });
    return set;
  }, [cycles]);

  // Predicted future period dates
  const predictedDates = useMemo(() => {
    const set = new Set<string>();
    if (last) {
      for (let i = 0; i < 3; i++) {
        const start = addDays(dateFromISO(last.start_date), cycleLen * (i + 1));
        for (let j = 0; j < 5; j++) set.add(isoDate(addDays(start, j)));
      }
    }
    return set;
  }, [last, cycleLen]);

  // Predicted ovulation window
  const ovulationDates = useMemo(() => {
    const set = new Set<string>();
    if (last) {
      for (let i = 0; i < 3; i++) {
        const ov = addDays(dateFromISO(last.start_date), (cycleLen * (i + 1)) - 14);
        set.add(isoDate(ov));
        set.add(isoDate(addDays(ov, -1)));
        set.add(isoDate(addDays(ov, 1)));
      }
    }
    return set;
  }, [last, cycleLen]);

  if (loading) {
    return <div className="px-5 py-6 space-y-4"><div className="skeleton h-48 rounded-3xl" /><div className="skeleton h-32 rounded-3xl" /></div>;
  }

  if (loadError) {
    return (
      <div className="px-5 pt-6 pb-28 max-w-2xl mx-auto">
        <div className="flex items-center gap-3 mb-5">
          <button onClick={back} aria-label="Back" className="tap-target rounded-full p-2 hover:bg-[rgb(var(--bg-soft))] transition"><ArrowLeft size={22} /></button>
          <h1 className="font-display text-2xl font-semibold tracking-tight">Cycle tracking</h1>
        </div>
        <ErrorState onRetry={() => void load()} message="We couldn't load your cycle history. Check your connection and try again." />
      </div>
    );
  }

  const calYear = calMonth.getFullYear();
  const calMonthIdx = calMonth.getMonth();
  const firstDay = new Date(calYear, calMonthIdx, 1);
  const daysInMonth = new Date(calYear, calMonthIdx + 1, 0).getDate();
  const startDow = firstDay.getDay();
  const todayStr = todayISO();

  return (
    <div className="px-5 pt-6 pb-28 max-w-2xl mx-auto">
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-3">
          <button onClick={back} aria-label="Back" className="tap-target rounded-full p-2 hover:bg-[rgb(var(--bg-soft))] transition"><ArrowLeft size={22} /></button>
          <h1 className="font-display text-2xl font-semibold tracking-tight">Cycle tracker</h1>
        </div>
        <Button size="md" onClick={() => setSheet({ mode: 'add' })}><Plus size={16} /> Log</Button>
      </div>

      {/* Tabs */}
      <div className="flex p-1 surface-2 rounded-2xl border border-soft gap-1 mb-5">
        {(['calendar', 'insights'] as const).map((t) => (
          <button key={t} onClick={() => setActiveTab(t)} aria-pressed={activeTab === t}
            className={cn('flex-1 tap-target rounded-xl px-3 py-2 text-sm font-semibold transition-all',
              activeTab === t ? 'gradient-bloom text-white shadow-soft' : 'text-soft')}>
            {t === 'calendar' ? 'Calendar' : 'Insights'}
          </button>
        ))}
      </div>

      {activeTab === 'calendar' && (
        <div className="space-y-4 animate-fade-up">
          {/* Hero status */}
          <Card className="relative overflow-hidden">
            <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full blur-3xl opacity-25" style={{ background: phase.tone }} />
            <div className="flex items-center gap-5 relative">
              <ProgressRing progress={cd ? (cd / cycleLen) * 100 : 0} size={120} stroke={11} color={phase.tone}>
                <span className="font-display text-2xl font-bold">{cd ?? '—'}</span>
                <span className="text-[10px] text-faint uppercase">cycle day</span>
              </ProgressRing>
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-xs font-semibold uppercase tracking-wide" style={{ color: phase.tone }}>{phase.name} phase</span>
                </div>
                {cd && cd <= 5 ? (
                  <p className="font-display text-xl font-semibold">On your period — be tender</p>
                ) : du !== null ? (
                  <p className="font-display text-xl font-semibold">~{du} days until next</p>
                ) : (
                  <p className="font-display text-xl font-semibold">Log to see predictions</p>
                )}
                <p className="text-sm text-soft mt-1">{phaseTip(phase.name)}</p>
              </div>
            </div>
          </Card>

          {/* Predictions row */}
          <div className="grid grid-cols-3 gap-3">
            <PredictionCard emoji="🌸" label="Next period" date={nextPeriodDate ? shortDate(isoDate(nextPeriodDate)) : '—'} tone="#ff619c" />
            <PredictionCard emoji="🥚" label="Ovulation" date={ovulationDate ? shortDate(isoDate(ovulationDate)) : '—'} tone="#a98dff" />
            <PredictionCard emoji="🔄" label="Cycle length" date={computed ? `${computed}d` : `${cycleLen}d`} tone="#4fc397" />
          </div>

          {/* Irregular cycle note */}
          {isIrregular && (
            <Card className="p-4 flex items-center gap-3">
              <Info size={18} style={{ color: 'rgb(var(--accent))' }} />
              <p className="text-sm text-soft">Your cycles vary by more than 7 days. This is common with PCOS — tracking helps you and your doctor understand your pattern.</p>
            </Card>
          )}

          {/* Animated Calendar */}
          <Card>
            <div className="flex items-center justify-between mb-4">
              <button onClick={() => setCalMonth(new Date(calYear, calMonthIdx - 1, 1))} className="tap-target grid place-items-center h-9 w-9 rounded-xl btn-ghost"><ChevronLeft size={18} /></button>
              <p className="font-display text-lg font-semibold">{firstDay.toLocaleString('en-US', { month: 'long', year: 'numeric' })}</p>
              <button onClick={() => setCalMonth(new Date(calYear, calMonthIdx + 1, 1))} className="tap-target grid place-items-center h-9 w-9 rounded-xl btn-ghost"><ChevronRight size={18} /></button>
            </div>
            {/* Day headers */}
            <div className="grid grid-cols-7 gap-1 mb-2">
              {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => <div key={i} className="text-center text-[10px] font-semibold text-faint">{d}</div>)}
            </div>
            {/* Calendar grid */}
            <div className="grid grid-cols-7 gap-1">
              {Array.from({ length: startDow }, (_, i) => <div key={`b${i}`} />)}
              {Array.from({ length: daysInMonth }, (_, i) => {
                const day = i + 1;
                const dateStr = isoDate(new Date(calYear, calMonthIdx, day));
                const isPeriod = periodDates.has(dateStr);
                const isPredicted = predictedDates.has(dateStr);
                const isOvulation = ovulationDates.has(dateStr);
                const isToday = dateStr === todayStr;
                const isPastOrToday = dateStr <= todayStr;
                return (
                  <button
                    key={day}
                    disabled={!isPastOrToday}
                    onClick={() => isPastOrToday && setSheet({ mode: 'add', prefillDate: dateStr })}
                    className={cn('relative grid place-items-center h-10 rounded-xl transition-all animate-fade-up',
                      isPeriod ? 'gradient-bloom text-white font-bold' : isPredicted ? 'text-white font-semibold' : isOvulation ? '' : 'hover:bg-[rgb(var(--bg-soft))]',
                      isPastOrToday ? 'cursor-pointer' : 'opacity-40 cursor-not-allowed')}
                    style={isPredicted ? { background: 'rgb(var(--primary) / 0.25)' } : isOvulation ? { background: 'rgb(169 141 255 / 0.18)' } : {}}
                  >
                    <span className={cn('text-xs', isPeriod ? 'text-white' : isOvulation ? 'text-[#a98dff] font-semibold' : 'text-soft')}>{day}</span>
                    {isToday && !isPeriod && <div className="absolute inset-0 rounded-xl border-2" style={{ borderColor: 'rgb(var(--primary))' }} />}
                    {isOvulation && <span className="absolute bottom-1 text-[8px]">🥚</span>}
                  </button>
                );
              })}
            </div>
            {/* Legend */}
            <div className="flex flex-wrap gap-3 mt-4 pt-3 border-t border-soft">
              <LegendItem color="#ff619c" label="Period" />
              <LegendItem color="rgb(var(--primary) / 0.25)" label="Predicted" />
              <LegendItem color="#a98dff" label="Ovulation" dashed />
            </div>
          </Card>

          {/* Phase guidance */}
          <div className="grid grid-cols-2 gap-3">
            <Card className="p-4">
              <Flower2 size={20} style={{ color: phase.tone }} />
              <p className="font-semibold text-sm mt-2">Support your phase</p>
              <p className="text-xs text-soft mt-1">{phaseFood(phase.name)}</p>
            </Card>
            <Card className="p-4">
              <Sparkles size={20} style={{ color: 'rgb(var(--accent))' }} />
              <p className="font-semibold text-sm mt-2">Gentle movement</p>
              <p className="text-xs text-soft mt-1">{phaseMove(phase.name)}</p>
            </Card>
          </div>

          {/* History */}
          <h2 className="font-display text-lg font-semibold mb-3">Cycle history</h2>
          {history.length === 0 ? (
            <EmptyState emoji="🌷" title="No cycles logged yet" desc="Log your last period to unlock predictions, calendar highlights, and phase guidance." action={<Button size="md" onClick={() => setSheet({ mode: 'add' })}><Plus size={16} /> Log a period</Button>} />
          ) : (
            <div className="space-y-2.5">
              {history.map((c) => (
                <Card key={c.id} className="p-4 flex items-center gap-3">
                  <div className="grid place-items-center h-11 w-11 rounded-2xl shrink-0" style={{ background: 'rgb(var(--primary) / 0.12)' }}>
                    <HeartPulse size={20} style={{ color: 'rgb(var(--primary))' }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-sm">Started {shortDate(c.start_date)}</p>
                    <p className="text-xs text-soft">
                      {c.length ? `${c.length}-day cycle · ` : ''}
                      {c.duration ? `${c.duration}-day period` : 'Ongoing'}
                      {c.flow_level ? ` · ${c.flow_level.toLowerCase()} flow` : ''}
                      {c.pain_level && c.pain_level !== 'none' ? ` · ${c.pain_level.toLowerCase()} pain` : ''}
                    </p>
                    {c.symptoms?.length > 0 && (
                      <p className="text-xs text-faint mt-0.5 truncate">{c.symptoms.join(', ')}</p>
                    )}
                  </div>
                  <div className="flex gap-1">
                    <button onClick={() => setSheet({ mode: 'edit', cycle: c })} aria-label="Edit" className="tap-target grid place-items-center h-8 w-8 rounded-lg btn-ghost"><Edit3 size={14} /></button>
                    <button onClick={() => remove(c.id)} aria-label="Delete" className="tap-target grid place-items-center h-8 w-8 rounded-lg text-faint hover:text-[rgb(var(--warning))]"><Trash2 size={14} /></button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'insights' && (
        <div className="space-y-4 animate-fade-up">
          {/* Monthly insights */}
          <Card>
            <div className="flex items-center gap-2 mb-3">
              <Sparkles size={16} style={{ color: 'rgb(var(--accent))' }} />
              <p className="font-semibold text-sm">Monthly insights</p>
            </div>
            <div className="grid grid-cols-3 gap-3 text-center">
              <InsightStat label="Cycles logged" value={`${cycles.length}`} />
              <InsightStat label="Avg cycle" value={computed ? `${computed}d` : '—'} />
              <InsightStat label="Regularity" value={isIrregular ? 'Variable' : 'Regular'} />
            </div>
          </Card>

          {/* Daily educational insight */}
          <Card className="bg-gradient-to-br from-[rgb(var(--surface))] to-[rgb(var(--surface-2))]">
            <div className="flex items-start gap-3">
              <span className="text-3xl">{dailyInsight.emoji}</span>
              <div>
                <p className="font-display text-base font-semibold">{dailyInsight.title}</p>
                <p className="text-sm text-soft mt-1">{dailyInsight.body}</p>
              </div>
            </div>
          </Card>

          {/* All insights */}
          <div className="space-y-2.5">
            {CYCLE_INSIGHTS.filter((c) => c.id !== dailyInsight.id).map((c) => (
              <Card key={c.id} className="p-4 flex items-start gap-3">
                <span className="text-2xl shrink-0">{c.emoji}</span>
                <div>
                  <p className="font-semibold text-sm">{c.title}</p>
                  <p className="text-xs text-soft mt-1">{c.body}</p>
                </div>
              </Card>
            ))}
          </div>

          <p className="text-xs text-faint text-center px-4">Bloom never diagnoses or creates medical fear. These insights are educational — always consult your healthcare provider for personal guidance.</p>
        </div>
      )}

      {sheet && <CycleSheet mode={sheet.mode} cycle={sheet.cycle} prefillDate={sheet.prefillDate} onClose={() => setSheet(null)} onSave={save} />}
    </div>
  );
}

function PredictionCard({ emoji, label, date, tone }: { emoji: string; label: string; date: string; tone: string }) {
  return (
    <Card className="p-3.5 text-center">
      <span className="text-2xl">{emoji}</span>
      <p className="text-[11px] font-semibold uppercase tracking-wide text-faint mt-1.5">{label}</p>
      <p className="font-display text-base font-bold mt-0.5" style={{ color: tone }}>{date}</p>
    </Card>
  );
}

function LegendItem({ color, label, dashed }: { color: string; label: string; dashed?: boolean }) {
  return (
    <div className="flex items-center gap-1.5">
      <div className={cn('h-3 w-3 rounded', dashed ? 'border-2 border-dashed' : '')} style={{ background: dashed ? 'transparent' : color, borderColor: dashed ? color : 'transparent' }} />
      <span className="text-[11px] text-soft">{label}</span>
    </div>
  );
}

function InsightStat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="font-display text-lg font-bold">{value}</p>
      <p className="text-[11px] text-soft mt-0.5">{label}</p>
    </div>
  );
}

function CycleSheet({ mode, cycle, prefillDate, onClose, onSave }: {
  mode: 'add' | 'edit'; cycle?: PeriodCycle; prefillDate?: string; onClose: () => void;
  onSave: (data: Partial<PeriodCycle>, id?: string) => void;
}) {
  const [start, setStart] = useState(cycle?.start_date ?? prefillDate ?? todayISO());
  const [end, setEnd] = useState(cycle?.end_date ?? '');
  const [flow, setFlow] = useState(cycle?.flow_level ?? '');
  const [pain, setPain] = useState(cycle?.pain_level ?? 'none');
  const [discharge, setDischarge] = useState(cycle?.discharge ?? '');
  const [moodVal, setMoodVal] = useState(cycle?.mood ?? '');
  const [syms, setSyms] = useState<string[]>(cycle?.symptoms ?? []);
  const [notes, setNotes] = useState(cycle?.notes ?? '');

  function toggleSym(s: string) {
    setSyms((arr) => arr.includes(s) ? arr.filter((x) => x !== s) : [...arr, s]);
  }

  function submit() {
    if (!start) return;
    onSave({
      start_date: start, end_date: end || null, flow_level: flow || null,
      pain_level: pain, discharge: discharge || null, mood: moodVal || null,
      symptoms: syms, notes: notes || undefined,
    }, cycle?.id);
  }

  return (
    <Sheet open onClose={onClose} title={mode === 'add' ? 'Log a period' : 'Edit period'}>
      <div className="space-y-4">
        <label className="block">
          <span className="text-sm font-semibold">Start date</span>
          <input type="date" value={start} onChange={(e) => setStart(e.target.value)} className="input mt-1.5" max={todayISO()} />
        </label>
        <label className="block">
          <span className="text-sm font-semibold">End date <span className="text-faint font-normal">(optional)</span></span>
          <input type="date" value={end} onChange={(e) => setEnd(e.target.value)} className="input mt-1.5" min={start} max={todayISO()} />
        </label>
        <div>
          <p className="text-sm font-semibold mb-2">Flow</p>
          <div className="flex flex-wrap gap-2">
            {FLOW_OPTIONS.map((f) => <button key={f} className="chip" aria-pressed={flow === f} onClick={() => setFlow(f)}>{f}</button>)}
          </div>
        </div>
        <div>
          <p className="text-sm font-semibold mb-2">Pain level</p>
          <div className="flex flex-wrap gap-2">
            {PAIN_OPTIONS.map((p) => <button key={p} className="chip" aria-pressed={pain === p} onClick={() => setPain(p.toLowerCase())}>{p}</button>)}
          </div>
        </div>
        <div>
          <p className="text-sm font-semibold mb-2">Discharge <span className="text-faint font-normal">(optional)</span></p>
          <div className="flex flex-wrap gap-2">
            {DISCHARGE_OPTIONS.map((d) => <button key={d} className="chip" aria-pressed={discharge === d} onClick={() => setDischarge(d.toLowerCase())}>{d}</button>)}
          </div>
        </div>
        <div>
          <p className="text-sm font-semibold mb-2">Mood <span className="text-faint font-normal">(optional)</span></p>
          <div className="flex flex-wrap gap-2">
            {MOODS.map((m) => <button key={m.id} className="chip flex items-center gap-1" aria-pressed={moodVal === m.id} onClick={() => setMoodVal(m.id)}><span>{m.emoji}</span> {m.label}</button>)}
          </div>
        </div>
        <div>
          <p className="text-sm font-semibold mb-2">Symptoms</p>
          <div className="flex flex-wrap gap-2">
            {CYCLE_SYMPTOMS.map((s) => <button key={s} className="chip" aria-pressed={syms.includes(s)} onClick={() => toggleSym(s)}>{s}</button>)}
          </div>
        </div>
        <label className="block">
          <span className="text-sm font-semibold">Notes <span className="text-faint font-normal">(optional)</span></span>
          <textarea className="input mt-1.5 min-h-[70px] resize-none" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="How did it feel?" />
        </label>
        <Button fullWidth onClick={submit}>{mode === 'add' ? 'Save period' : 'Update period'}</Button>
      </div>
    </Sheet>
  );
}

function phaseTip(name: string): string {
  return {
    Menstrual: 'Rest, iron-rich foods, and warmth. Gentle movement only.',
    Follicular: 'Energy rises. A great time for new habits and strength.',
    Ovulation: 'Peak energy. Make the most of movement and connection.',
    Luteal: 'Energy may dip. Lean on protein, fibre, and magnesium.',
    Unknown: 'Log a period to see personalised phase guidance.',
  }[name] || '';
}
function phaseFood(name: string): string {
  return {
    Menstrual: 'Beetroot, leafy greens, dark chocolate for iron.',
    Follicular: 'Fresh veg, fermented foods, light proteins.',
    Ovulation: 'Colourful salads, berries, healthy fats.',
    Luteal: 'Pumpkin seeds, magnesium foods, complex carbs.',
    Unknown: 'A balanced PCOS plate supports every phase.',
  }[name] || '';
}
function phaseMove(name: string): string {
  return {
    Menstrual: 'Gentle yoga, stretching, slow walks.',
    Follicular: 'Strength training, brisk walks, new routines.',
    Ovulation: 'Higher-intensity workouts, dancing, social movement.',
    Luteal: 'Pilates, moderate walks, stress-easing movement.',
    Unknown: 'Any gentle movement supports your cycle.',
  }[name] || '';
}
