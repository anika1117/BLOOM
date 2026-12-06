import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useNav } from '@/context/NavContext';
import { useToast } from '@/components/ui/Toast';
import { fetchMedications, addMedication, updateMedication, deleteMedication, fetchMedChecks, toggleMedCheck } from '@/lib/api';
import { supabase } from '@/lib/supabase';
import type { Medication, MedicationCheck } from '@/lib/types';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Sheet } from '@/components/ui/Sheet';
import { EmptyState, ErrorState } from '@/components/ui/Feedback';
import { ProgressRing } from '@/components/ui/ProgressRing';
import { ArrowLeft, Plus, Pill, Trash2, Edit3, Check, Clock, TrendingUp, Bell } from 'lucide-react';
import { todayISO, shortDate, isoDate, addDays } from '@/lib/utils';
import { cn } from '@/lib/cn';

const TIMES = ['Morning', 'Midday', 'Evening', 'Night'];
const FREQS = ['Once daily', 'Twice daily', 'Three times daily', 'As needed', 'Weekly'];

export function MedicationScreen() {
  const { user } = useAuth();
  const { back } = useNav();
  const { toast } = useToast();
  const [meds, setMeds] = useState<Medication[]>([]);
  const [checks, setChecks] = useState<MedicationCheck[]>([]);
  const [allChecks, setAllChecks] = useState<MedicationCheck[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [sheet, setSheet] = useState<null | { mode: 'add' | 'edit'; med?: Medication }>(null);
  const [activeTab, setActiveTab] = useState<'today' | 'adherence' | 'history'>('today');

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setLoadError(false);
    try {
      const [m, c] = await Promise.all([fetchMedications(user.id), fetchMedChecks(user.id)]);
      // Fetch last 30 days of checks for adherence
      const { data: histData, error } = await supabase
        .from('medication_checks')
        .select('*')
        .eq('user_id', user.id)
        .order('check_date', { ascending: false })
        .limit(200);
      if (error) throw error;
      setMeds(m);
      setChecks(c);
      setAllChecks((histData ?? []) as MedicationCheck[]);
    } catch (e) {
      console.error('medication load error', e);
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => { void load(); }, [load]);

  const today = todayISO();
  const active = meds.filter((m) => m.active);

  // Adherence calculations
  const adherence = useMemo(() => {
    const last30 = allChecks.filter((c) => c.check_date >= isoDate(addDays(new Date(), -29)));
    const total = last30.length;
    const taken = last30.filter((c) => c.taken).length;
    const pct = total ? Math.round((taken / total) * 100) : 0;
    // Per-medication adherence
    const perMed = active.map((med) => {
      const medChecks = last30.filter((c) => c.medication_id === med.id);
      const medTaken = medChecks.filter((c) => c.taken).length;
      const medPct = medChecks.length ? Math.round((medTaken / medChecks.length) * 100) : 0;
      // Streak: consecutive taken days
      let streak = 0;
      const medByDate = medChecks.sort((a, b) => b.check_date.localeCompare(a.check_date));
      for (const c of medByDate) { if (c.taken) streak++; else break; }
      return { med, pct: medPct, taken: medTaken, total: medChecks.length, streak };
    });
    // Current streak (all meds taken today)
    let allStreak = 0;
    for (let i = 0; i < 30; i++) {
      const d = isoDate(addDays(new Date(), -i));
      const dayChecks = last30.filter((c) => c.check_date === d);
      if (dayChecks.length > 0 && dayChecks.every((c) => c.taken)) allStreak++;
      else if (i === 0) continue; // skip today if not all taken yet
      else break;
    }
    return { pct, total, taken, perMed, allStreak };
  }, [allChecks, active]);

  // History: group checks by date
  const history = useMemo(() => {
    const byDate: Record<string, MedicationCheck[]> = {};
    allChecks.forEach((c) => {
      if (!byDate[c.check_date]) byDate[c.check_date] = [];
      byDate[c.check_date].push(c);
    });
    return Object.entries(byDate).sort((a, b) => b[0].localeCompare(a[0])).slice(0, 14);
  }, [allChecks]);

  async function toggle(medId: string, taken: boolean) {
    if (!user) return;
    try {
      await toggleMedCheck(user.id, medId, today, taken);
      const [updatedChecks, historyResult] = await Promise.all([
        fetchMedChecks(user.id),
        supabase
          .from('medication_checks')
          .select('*')
          .eq('user_id', user.id)
          .order('check_date', { ascending: false })
          .limit(200),
      ]);
      if (historyResult.error) throw historyResult.error;
      setChecks(updatedChecks);
      setAllChecks((historyResult.data ?? []) as MedicationCheck[]);
      if (taken) toast('Marked as taken — gently done 🌸', 'success');
    } catch (e) {
      console.error('medication check refresh error', e);
      toast('Could not update medication history — please try again', 'error');
    }
  }

  async function save(data: Partial<Medication>, id?: string) {
    if (!user) return;
    try {
      if (id) await updateMedication(id, data);
      else await addMedication(user.id, data);
      setMeds(await fetchMedications(user.id));
      toast(id ? 'Medication updated' : 'Medication added', 'success');
      setSheet(null);
    } catch (e) {
      console.error(e);
      toast('Could not save', 'error');
    }
  }

  async function remove(id: string) {
    if (!user) return;
    try {
      await deleteMedication(id);
      setMeds(await fetchMedications(user.id));
      toast('Medication removed', 'info');
    } catch { toast('Could not remove', 'error'); }
  }

  if (loading) return <div className="px-5 py-6 space-y-4"><div className="skeleton h-32 rounded-3xl" /></div>;
  if (loadError) {
    return (
      <div className="px-5 pt-6 pb-28 max-w-2xl mx-auto">
        <div className="flex items-center gap-3 mb-5">
          <button onClick={back} aria-label="Back" className="tap-target rounded-full p-2 hover:bg-[rgb(var(--bg-soft))] transition"><ArrowLeft size={22} /></button>
          <h1 className="font-display text-2xl font-semibold tracking-tight">Medication</h1>
        </div>
        <ErrorState onRetry={() => void load()} message="We couldn't load your medications or dose history. Check your connection and try again." />
      </div>
    );
  }

  return (
    <div className="px-5 pt-6 pb-28 max-w-2xl mx-auto">
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-3">
          <button onClick={back} aria-label="Back" className="tap-target rounded-full p-2 hover:bg-[rgb(var(--bg-soft))] transition"><ArrowLeft size={22} /></button>
          <h1 className="font-display text-2xl font-semibold tracking-tight">Medication</h1>
        </div>
        <Button size="md" onClick={() => setSheet({ mode: 'add' })}><Plus size={16} /> Add</Button>
      </div>

      {/* Tabs */}
      <div className="flex p-1 surface-2 rounded-2xl border border-soft gap-1 mb-5">
        {(['today', 'adherence', 'history'] as const).map((t) => (
          <button key={t} onClick={() => setActiveTab(t)} aria-pressed={activeTab === t}
            className={cn('flex-1 tap-target rounded-xl px-3 py-2 text-sm font-semibold transition-all',
              activeTab === t ? 'gradient-bloom text-white shadow-soft' : 'text-soft')}>
            {t === 'today' ? 'Today' : t === 'adherence' ? 'Adherence' : 'History'}
          </button>
        ))}
      </div>

      {activeTab === 'today' && (
        <div className="space-y-3 animate-fade-up">
          {active.length === 0 ? (
            <EmptyState emoji="💊" title="No medications yet" desc="Add supplements or prescriptions to get gentle daily reminders. Bloom never judges a missed dose." action={<Button size="md" onClick={() => setSheet({ mode: 'add' })}><Plus size={16} /> Add your first</Button>} />
          ) : (
            <>
              {active.map((m) => {
                const taken = checks.some((c) => c.medication_id === m.id && c.check_date === today && c.taken);
                return (
                  <Card key={m.id} className="p-4">
                    <div className="flex items-start gap-3">
                      <button onClick={() => toggle(m.id, !taken)} aria-pressed={taken}
                        className={cn('mt-0.5 grid place-items-center h-11 w-11 rounded-2xl border-2 transition shrink-0 tap-target', taken ? 'border-transparent gradient-bloom' : 'border-soft')}>
                        {taken ? <Check size={20} className="text-white" /> : <Pill size={20} className="text-faint" />}
                      </button>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold">{m.name}</p>
                        {m.dosage && <p className="text-sm text-soft">{m.dosage}</p>}
                        <div className="flex flex-wrap gap-1.5 mt-2">
                          {m.frequency && <span className="text-[11px] px-2 py-0.5 rounded-full bg-[rgb(var(--surface-2))] text-soft">{m.frequency}</span>}
                          {m.time_of_day?.map((t) => <span key={t} className="text-[11px] px-2 py-0.5 rounded-full bg-[rgb(var(--surface-2))] text-soft inline-flex items-center gap-1"><Clock size={9} /> {t}</span>)}
                        </div>
                        {m.notes && <p className="text-xs text-faint mt-2">{m.notes}</p>}
                      </div>
                      <div className="flex gap-1 shrink-0">
                        <button onClick={() => setSheet({ mode: 'edit', med: m })} aria-label="Edit" className="tap-target grid place-items-center h-8 w-8 rounded-lg btn-ghost"><Edit3 size={14} /></button>
                        <button onClick={() => remove(m.id)} aria-label="Delete" className="tap-target grid place-items-center h-8 w-8 rounded-lg text-faint hover:text-[rgb(var(--warning))]"><Trash2 size={14} /></button>
                      </div>
                    </div>
                    <p className="text-xs mt-3" style={{ color: taken ? 'rgb(var(--success))' : 'rgb(var(--text-faint))' }}>
                      {taken ? 'Taken today — well done.' : 'Not yet taken today. Take when ready — no rush, no guilt.'}
                    </p>
                  </Card>
                );
              })}
              {/* Gentle reminder note */}
              <Card className="p-4 flex items-center gap-3">
                <Bell size={18} style={{ color: 'rgb(var(--accent))' }} />
                <p className="text-sm text-soft">Reminders are gentle and supportive. If you miss a dose, Bloom simply encourages you to continue — never alarms.</p>
              </Card>
            </>
          )}
        </div>
      )}

      {activeTab === 'adherence' && (
        <div className="space-y-4 animate-fade-up">
          {/* Overall adherence */}
          <Card className="relative overflow-hidden">
            <div className="absolute -right-8 -top-8 h-36 w-36 rounded-full blur-3xl opacity-15" style={{ background: 'rgb(var(--primary))' }} />
            <div className="flex items-center gap-5 relative">
              <ProgressRing progress={adherence.pct} size={110} stroke={11} color="rgb(var(--primary))">
                <span className="font-display text-2xl font-bold">{adherence.pct}%</span>
                <span className="text-[10px] text-faint uppercase">adherence</span>
              </ProgressRing>
              <div className="flex-1">
                <p className="text-xs text-soft font-semibold uppercase tracking-wide">Last 30 days</p>
                <p className="font-display text-lg font-semibold mt-1">{adherence.taken} of {adherence.total} doses taken</p>
                {adherence.allStreak > 0 && (
                  <p className="text-sm text-soft mt-1">🔥 {adherence.allStreak}-day perfect streak — beautifully consistent</p>
                )}
              </div>
            </div>
          </Card>

          {/* Per-medication adherence */}
          {adherence.perMed.length > 0 && (
            <div className="space-y-3">
              {adherence.perMed.map(({ med, pct, taken, total, streak }) => (
                <Card key={med.id} className="p-4">
                  <div className="flex items-center justify-between mb-2">
                    <div>
                      <p className="font-semibold text-sm">{med.name}</p>
                      {med.dosage && <p className="text-xs text-soft">{med.dosage}</p>}
                    </div>
                    <span className="font-display text-lg font-bold">{pct}%</span>
                  </div>
                  <div className="h-2.5 rounded-full bg-[rgb(var(--border) / 0.5)] overflow-hidden mb-2">
                    <div className="h-full rounded-full transition-all duration-700" style={{ width: `${pct}%`, background: 'linear-gradient(90deg, rgb(var(--primary)), rgb(var(--accent)))' }} />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-faint">
                    <span>{taken}/{total} doses taken</span>
                    {streak > 0 && <span className="flex items-center gap-1">🔥 {streak}-day streak</span>}
                  </div>
                </Card>
              ))}
            </div>
          )}

          <Card className="bg-gradient-to-br from-[rgb(var(--surface))] to-[rgb(var(--surface-2))]">
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp size={16} style={{ color: 'rgb(var(--accent))' }} />
              <p className="font-semibold text-sm">A gentle note</p>
            </div>
            <p className="text-sm text-soft">
              {adherence.pct >= 80
                ? 'You’re maintaining a beautiful routine. Consistency with medication supports your long-term wellbeing.'
                : adherence.pct >= 50
                  ? 'You’re building a habit. Every dose taken is a step forward — be proud of the progress.'
                  : 'Some days are harder than others. Bloom is here to gently support you, never to judge. Consider linking your medication to a daily habit like breakfast.'}
            </p>
          </Card>
        </div>
      )}

      {activeTab === 'history' && (
        <div className="space-y-3 animate-fade-up">
          {history.length === 0 ? (
            <EmptyState emoji="📋" title="No history yet" desc="Your medication history will appear here as you log doses." />
          ) : (
            history.map(([date, dayChecks]) => {
              const allTaken = dayChecks.every((c) => c.taken);
              const medNames = dayChecks.map((c) => meds.find((m) => m.id === c.medication_id)?.name).filter(Boolean);
              return (
                <Card key={date} className="p-4 flex items-center gap-3">
                  <div className={cn('grid place-items-center h-10 w-10 rounded-2xl shrink-0', allTaken ? 'gradient-bloom' : 'bg-[rgb(var(--surface-2))]')}>
                    {allTaken ? <Check size={18} className="text-white" /> : <Clock size={18} className="text-faint" />}
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold text-sm">{shortDate(date)}</p>
                    <p className="text-xs text-soft">{dayChecks.filter((c) => c.taken).length}/{dayChecks.length} taken{medNames.length > 0 ? ` — ${medNames.join(', ')}` : ''}</p>
                  </div>
                  {allTaken && <span className="text-xs font-semibold" style={{ color: 'rgb(var(--success))' }}>All taken</span>}
                </Card>
              );
            })
          )}
        </div>
      )}

      {sheet && <MedSheet mode={sheet.mode} med={sheet.med} onClose={() => setSheet(null)} onSave={save} />}
    </div>
  );
}

function MedSheet({ mode, med, onClose, onSave }: {
  mode: 'add' | 'edit'; med?: Medication; onClose: () => void;
  onSave: (data: Partial<Medication>, id?: string) => void;
}) {
  const [name, setName] = useState(med?.name ?? '');
  const [dosage, setDosage] = useState(med?.dosage ?? '');
  const [frequency, setFrequency] = useState(med?.frequency ?? 'Once daily');
  const [times, setTimes] = useState<string[]>(med?.time_of_day ?? ['Morning']);
  const [notes, setNotes] = useState(med?.notes ?? '');

  function toggleTime(t: string) {
    setTimes((arr) => arr.includes(t) ? arr.filter((x) => x !== t) : [...arr, t]);
  }

  function submit() {
    if (!name.trim()) return;
    onSave({ name, dosage, frequency, time_of_day: times, notes }, med?.id);
  }

  return (
    <Sheet open onClose={onClose} title={mode === 'add' ? 'Add medication' : 'Edit medication'}>
      <div className="space-y-4">
        <label className="block">
          <span className="text-sm font-semibold">Name</span>
          <input className="input mt-1.5" placeholder="e.g. Metformin, Inositol, Multivitamin" value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <label className="block">
          <span className="text-sm font-semibold">Dosage <span className="text-faint font-normal">(optional)</span></span>
          <input className="input mt-1.5" placeholder="e.g. 500mg, 1 tablet" value={dosage} onChange={(e) => setDosage(e.target.value)} />
        </label>
        <div>
          <p className="text-sm font-semibold mb-2">Frequency</p>
          <div className="flex flex-wrap gap-2">
            {FREQS.map((f) => <button key={f} className="chip" aria-pressed={frequency === f} onClick={() => setFrequency(f)}>{f}</button>)}
          </div>
        </div>
        <div>
          <p className="text-sm font-semibold mb-2">Reminder times</p>
          <div className="flex flex-wrap gap-2">
            {TIMES.map((t) => <button key={t} className="chip" aria-pressed={times.includes(t)} onClick={() => toggleTime(t)}>{t}</button>)}
          </div>
        </div>
        <label className="block">
          <span className="text-sm font-semibold">Notes <span className="text-faint font-normal">(optional)</span></span>
          <textarea className="input mt-1.5 min-h-[70px] resize-none" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="e.g. Take with food" />
        </label>
        <Button fullWidth onClick={submit}>{mode === 'add' ? 'Add medication' : 'Save changes'}</Button>
      </div>
    </Sheet>
  );
}
