import { useEffect, useState, useRef, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useNav } from '@/context/NavContext';
import { useToast } from '@/components/ui/Toast';
import { fetchDailyLog, upsertDailyLog, fetchSymptomLog, upsertSymptomLog } from '@/lib/api';
import { aggregateSessions, fetchSessionsForDate } from '@/lib/activityService';
import { todayISO, pct, encouragement } from '@/lib/utils';
import type { DailyLog, Mood, SymptomLog } from '@/lib/types';
import { TARGETS, MOODS, SYMPTOMS, MODULES } from '@/lib/constants';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ProgressRing } from '@/components/ui/ProgressRing';
import { ErrorState } from '@/components/ui/Feedback';
import { ArrowLeft, Plus, Minus, Check, Moon, Smile, Brain } from 'lucide-react';
import { cn } from '@/lib/cn';

export function LogScreen({ moduleId }: { moduleId: string }) {
  const { user } = useAuth();
  const { navigate, back } = useNav();
  const { toast } = useToast();
  const [log, setLog] = useState<DailyLog | null>(null);
  const [symptomLog, setSymptomLog] = useState<SymptomLog | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setLoadError(false);
    try {
      const [l, s] = await Promise.all([fetchDailyLog(user.id), fetchSymptomLog(user.id)]);
      setLog(l);
      setSymptomLog(s);
    } catch (e) {
      console.error('log load error', e);
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => { void load(); }, [load]);

  const mod = MODULES.find((m) => m.id === moduleId);

  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingSave = useRef<{ patch: Partial<DailyLog>; message?: string } | null>(null);

  const save = useCallback(async (patch: Partial<DailyLog>, msg?: string) => {
    if (!user) return;
    setSaving(true);
    try {
      const updated = await upsertDailyLog(user.id, todayISO(), patch);
      setLog(updated);
      if (msg) toast(msg, 'success');
    } catch (e) {
      console.error(e);
      toast('Could not save — try again', 'error');
    } finally {
      setSaving(false);
    }
  }, [toast, user]);

  const debouncedSave = useCallback((patch: Partial<DailyLog>, msg?: string) => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    pendingSave.current = { patch, message: msg };
    saveTimer.current = setTimeout(() => {
      saveTimer.current = null;
      const pending = pendingSave.current;
      pendingSave.current = null;
      if (pending) void save(pending.patch, pending.message);
    }, 500);
  }, [save]);

  useEffect(() => () => {
    if (!saveTimer.current) return;
    clearTimeout(saveTimer.current);
    saveTimer.current = null;
    const pending = pendingSave.current;
    pendingSave.current = null;
    if (pending) void save(pending.patch, pending.message);
  }, [save]);

  async function saveSymptoms(symptoms: Record<string, number>, notes?: string) {
    if (!user) return;
    setSaving(true);
    try {
      const updated = await upsertSymptomLog(user.id, todayISO(), symptoms, notes);
      setSymptomLog(updated);
      toast('Symptoms saved', 'success');
    } catch (e) {
      console.error(e);
      toast('Could not save — try again', 'error');
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="px-5 py-6 space-y-4">
        <div className="skeleton h-12 w-32 rounded-2xl" />
        <div className="skeleton h-64 rounded-3xl" />
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="px-5 pt-6 pb-28 max-w-2xl mx-auto">
        <div className="flex items-center gap-3 mb-5">
          <button onClick={back} aria-label="Back" className="tap-target rounded-full p-2 hover:bg-[rgb(var(--bg-soft))] transition"><ArrowLeft size={22} /></button>
          <h1 className="font-display text-2xl font-semibold tracking-tight">Daily log</h1>
        </div>
        <ErrorState onRetry={() => void load()} message="We couldn't load your daily log and symptoms. Check your connection and try again." />
      </div>
    );
  }

  return (
    <div className="px-5 pt-6 pb-28 max-w-2xl mx-auto">
      <div className="flex items-center gap-3 mb-5">
        <button onClick={back} aria-label="Back" className="tap-target rounded-full p-2 hover:bg-[rgb(var(--bg-soft))] transition">
          <ArrowLeft size={22} />
        </button>
        <div className="flex items-center gap-2.5">
          {mod && (
            <div className="grid place-items-center h-10 w-10 rounded-2xl" style={{ background: `${mod.color}22` }}>
              <mod.icon size={20} style={{ color: mod.color }} />
            </div>
          )}
          <div>
            <h1 className="font-display text-2xl font-semibold tracking-tight">{titleFor(moduleId)}</h1>
            <p className="text-sm text-soft">{subtitleFor(moduleId)}</p>
          </div>
        </div>
      </div>

      <div className="animate-fade-up">
        {moduleId === 'hydration' && <HydrationEditor log={log} saving={saving} onSave={save} />}
        {moduleId === 'protein' && <NutritionEditor field="protein_g" label="Protein" emoji="🥚" log={log} target={TARGETS.protein_g} unit="g" color="#ff85b3" tip="Eggs, dal, Greek yoghurt, paneer, fish, chicken, tofu." saving={saving} onSave={debouncedSave} />}
        {moduleId === 'fibre' && <NutritionEditor field="fibre_g" label="Fibre" emoji="🥦" log={log} target={TARGETS.fibre_g} unit="g" color="#2bab7c" tip="Whole grains, lentils, vegetables, berries, seeds." saving={saving} onSave={debouncedSave} />}
        {moduleId === 'carbs' && <NutritionEditor field="carbs_g" label="Carbohydrates" emoji="🌾" log={log} target={TARGETS.carbs_g} unit="g" color="#ffb388" tip="Choose slow-release: brown rice, oats, sweet potato." saving={saving} onSave={debouncedSave} />}
        {moduleId === 'fat' && <NutritionEditor field="fat_g" label="Healthy fats" emoji="🥑" log={log} target={TARGETS.fat_g} unit="g" color="#a98dff" tip="Avocado, nuts, seeds, olive oil, ghee in moderation." saving={saving} onSave={debouncedSave} />}
        {moduleId === 'fruit_veg' && <NutritionEditor field="fruit_veg_servings" label="Fruit & veg" emoji="🍎" log={log} target={TARGETS.fruit_veg_servings} unit="servings" color="#4fc397" tip="Aim for a rainbow — three colours per plate." saving={saving} onSave={debouncedSave} />}
        {moduleId === 'activity' && <MovementSummary />}
        {moduleId === 'strength' && <MovementSummary />}
        {moduleId === 'sleep' && <SleepEditor log={log} onSave={debouncedSave} />}
        {moduleId === 'mood' && <MoodEditor log={log} onSave={debouncedSave} />}
        {moduleId === 'stress' && <StressEditor log={log} onSave={debouncedSave} />}
      </div>

      <SymptomSection symptomLog={symptomLog} saving={saving} onSave={saveSymptoms} />

      <div className="mt-6">
        <Button variant="ghost" fullWidth onClick={() => navigate('/home')}>Back to dashboard</Button>
      </div>
    </div>
  );
}

function titleFor(id: string): string {
  return { hydration: 'Hydration', protein: 'Protein', fibre: 'Fibre', carbs: 'Carbohydrates', fat: 'Healthy fats', fruit_veg: 'Fruit & veg', activity: 'Movement', strength: 'Strength', sleep: 'Sleep', mood: 'Mood', stress: 'Stress' }[id] || 'Log';
}
function subtitleFor(id: string): string {
  return {
    hydration: 'Small sips, big difference.',
    protein: 'Steady blood sugar starts here.',
    fibre: 'Nourish your hormones and gut.',
    carbs: 'Slow-release energy, gently.',
    fat: 'Fats help your body make hormones.',
    fruit_veg: 'Antioxidants ease inflammation.',
    activity: 'Movement improves insulin sensitivity.',
    strength: 'Build muscle, support metabolism.',
    sleep: 'Rest balances your hormones.',
    mood: 'Your feelings are welcome here.',
    stress: 'Lower stress, lower cortisol.',
  }[id] || '';
}

// ---------- Hydration ----------
function HydrationEditor({ log, saving, onSave }: { log: DailyLog | null; saving: boolean; onSave: (p: Partial<DailyLog>, msg?: string) => void }) {
  const glasses = log?.hydration_glasses ?? 0;
  const target = TARGETS.hydration_glasses;
  const p = pct(glasses, target);
  return (
    <Card>
      <div className="flex items-center justify-around mb-5">
        <ProgressRing progress={p} size={130} stroke={11} color="#2bab7c">
          <span className="font-display text-3xl font-bold">{glasses}</span>
          <span className="text-xs text-faint">of {target}</span>
        </ProgressRing>
        <div className="text-center">
          <p className="text-4xl mb-1">💧</p>
          <p className="text-sm text-soft">{glasses * 250} ml</p>
        </div>
      </div>
      <div className="flex gap-3 mb-4">
        <Button variant="ghost" onClick={() => onSave({ hydration_glasses: Math.max(0, glasses - 1), hydration_ml: Math.max(0, glasses - 1) * 250 })} disabled={saving || glasses === 0} className="flex-1">
          <Minus size={18} /> One less
        </Button>
        <Button onClick={() => { onSave({ hydration_glasses: glasses + 1, hydration_ml: (glasses + 1) * 250 }, glasses + 1 >= target ? 'Hydration goal reached 🌸' : undefined); }} disabled={saving} className="flex-1">
          <Plus size={18} /> Add a glass
        </Button>
      </div>
      <p className="text-sm text-soft text-center">{encouragement(p)}</p>
    </Card>
  );
}

// ---------- Nutrition ----------
function NutritionEditor({ field, label, emoji, log, target, unit, color, tip, saving, onSave }: {
  field: keyof DailyLog; label: string; emoji: string; log: DailyLog | null; target: number; unit: string; color: string; tip: string; saving: boolean; onSave: (p: Partial<DailyLog>, msg?: string) => void;
}) {
  const value = (log?.[field] as number) ?? 0;
  const p = pct(value, target);
  const step = unit === 'g' ? 5 : 1;

  function set(v: number) {
    const clamped = Math.max(0, v);
    onSave({ [field]: clamped } as Partial<DailyLog>, v >= target ? `${label} goal reached 🌸` : undefined);
  }

  return (
    <Card>
      <div className="flex items-center justify-around mb-5">
        <ProgressRing progress={p} size={130} stroke={11} color={color}>
          <span className="font-display text-3xl font-bold">{value}</span>
          <span className="text-xs text-faint">{unit}</span>
        </ProgressRing>
        <div className="text-center max-w-[40%]">
          <p className="text-4xl mb-1">{emoji}</p>
          <p className="text-sm text-soft">Target {target}{unit}</p>
        </div>
      </div>

      <div className="flex items-center gap-3 mb-4">
        <button onClick={() => set(value - step)} disabled={saving || value === 0} className="tap-target grid place-items-center h-12 w-12 rounded-2xl btn-ghost" aria-label="Decrease">
          <Minus size={20} />
        </button>
        <input
          type="number"
          value={value || ''}
          onChange={(e) => set(Number(e.target.value))}
          className="input text-center font-display text-xl font-bold"
          placeholder="0"
          inputMode="numeric"
        />
        <button onClick={() => set(value + step)} disabled={saving} className="tap-target grid place-items-center h-12 w-12 rounded-2xl btn-primary" aria-label="Increase">
          <Plus size={20} />
        </button>
      </div>

      <div className="flex flex-wrap gap-2 justify-center">
        {[step, step * 2, step * 3, step * 5].map((n) => (
          <button key={n} onClick={() => set(value + n)} disabled={saving} className="chip">+{n}{unit}</button>
        ))}
      </div>

      <p className="text-sm text-soft text-center mt-4">{tip}</p>
    </Card>
  );
}

// ---------- Movement (read-only summary; logging lives on the Movement screen) ----------
function MovementSummary() {
  const { user } = useAuth();
  const { navigate } = useNav();
  const [totals, setTotals] = useState<{ steps: number; walkingMinutes: number; strengthMinutes: number; otherMinutes: number; calories: number } | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setLoadError(false);
    try {
      const sessions = await fetchSessionsForDate(user.id, todayISO());
      setTotals(aggregateSessions(sessions));
    } catch (e) {
      console.error('movement summary load error', e);
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => { void load(); }, [load]);

  const target = TARGETS.activity_minutes;
  const mins = (totals?.walkingMinutes ?? 0) + (totals?.strengthMinutes ?? 0) + (totals?.otherMinutes ?? 0);

  return (
    <Card>
      <div className="flex items-center justify-around mb-5">
        <ProgressRing progress={pct(mins, target)} size={130} stroke={11} color="#ff7335">
          <span className="font-display text-3xl font-bold">{mins}</span>
          <span className="text-xs text-faint">min</span>
        </ProgressRing>
        <div className="text-center">
          <p className="text-4xl mb-1">🚶‍♀️</p>
          <p className="text-sm text-soft">Target {target} min</p>
        </div>
      </div>
      {loading ? (
        <p className="text-sm text-soft text-center">Loading today's activity…</p>
      ) : loadError ? (
        <ErrorState onRetry={() => void load()} message="We couldn't load today's movement summary. Check your connection and try again." />
      ) : (
        <p className="text-sm text-soft text-center">
          {mins > 0
            ? `Today so far: ${(totals?.steps ?? 0).toLocaleString()} steps, ${totals?.walkingMinutes ?? 0} min walking, ${totals?.strengthMinutes ?? 0} min strength${(totals?.otherMinutes ?? 0) > 0 ? `, ${totals?.otherMinutes} min other activity` : ''}.`
            : 'No activity logged yet today.'}
        </p>
      )}
      <Button fullWidth className="mt-4" onClick={() => navigate('/activity')}>
        <Plus size={18} /> Log an activity
      </Button>
      <p className="text-sm text-soft text-center mt-4">Even a short walk after meals steadies blood sugar.</p>
    </Card>
  );
}

// ---------- Sleep ----------
function SleepEditor({ log, onSave }: { log: DailyLog | null; onSave: (p: Partial<DailyLog>, msg?: string) => void }) {
  const hours = log?.sleep_hours ?? 0;
  const quality = log?.sleep_quality ?? 0;
  const target = TARGETS.sleep_hours;
  const qualities = ['Poor', 'Fair', 'Okay', 'Good', 'Great', 'Restful'];

  return (
    <Card>
      <div className="flex items-center justify-around mb-5">
        <ProgressRing progress={pct(hours, target)} size={130} stroke={11} color="#603fbd">
          <span className="font-display text-3xl font-bold">{hours || '—'}</span>
          <span className="text-xs text-faint">hrs</span>
        </ProgressRing>
        <div className="text-center">
          <Moon size={36} style={{ color: '#603fbd' }} />
          <p className="text-sm text-soft mt-1">Target {target} hrs</p>
        </div>
      </div>

      <p className="text-sm font-semibold mb-2">How long did you sleep?</p>
      <input type="range" min={0} max={12} step={0.5} value={hours} onChange={(e) => onSave({ sleep_hours: Number(e.target.value) })} className="w-full accent-[rgb(var(--accent))] mb-4" />

      <p className="text-sm font-semibold mb-2">How was the quality?</p>
      <div className="grid grid-cols-3 gap-2 mb-4">
        {qualities.map((q, i) => (
          <button key={q} onClick={() => onSave({ sleep_quality: i + 1 })} aria-pressed={quality === i + 1} className={cn('chip py-3', quality === i + 1 && 'gradient-bloom text-white border-transparent')}>{q}</button>
        ))}
      </div>
      <p className="text-sm text-soft text-center">Consistency matters more than perfection — same sleep and wake time helps most.</p>
    </Card>
  );
}

// ---------- Mood ----------
function MoodEditor({ log, onSave }: { log: DailyLog | null; onSave: (p: Partial<DailyLog>, msg?: string) => void }) {
  const mood = log?.mood;
  const note = log?.mood_note ?? '';
  return (
    <Card>
      <p className="text-sm font-semibold mb-3">How are you feeling today?</p>
      <div className="grid grid-cols-5 gap-2 mb-4">
        {MOODS.map((m) => (
          <button key={m.id} onClick={() => onSave({ mood: m.id as Mood })} aria-pressed={mood === m.id}
            className={cn('flex flex-col items-center gap-1.5 py-3 rounded-2xl border-2 transition-all', mood === m.id ? 'border-transparent shadow-soft' : 'border-soft')}
            style={mood === m.id ? { background: `${m.color}22` } : {}}>
            <span className="text-2xl">{m.emoji}</span>
            <span className="text-[11px] font-semibold">{m.label}</span>
          </button>
        ))}
      </div>
      <label className="block">
        <span className="text-sm font-semibold">A note for today <span className="text-faint font-normal">(optional)</span></span>
        <textarea className="input mt-1.5 min-h-[90px] resize-none" placeholder="One sentence about how you feel…" value={note} onChange={(e) => onSave({ mood_note: e.target.value })} />
      </label>
      <p className="text-sm text-soft text-center mt-3">All feelings are welcome here. Naming them is part of caring for yourself.</p>
    </Card>
  );
}

// ---------- Stress ----------
function StressEditor({ log, onSave }: { log: DailyLog | null; onSave: (p: Partial<DailyLog>, msg?: string) => void }) {
  const level = log?.stress_level ?? 0;
  const labels = ['Calm', 'Easy', 'Mild', 'Moderate', 'High', 'Overwhelmed'];
  return (
    <Card>
      <div className="flex items-center gap-3 mb-5">
        <Brain size={36} style={{ color: '#9070ff' }} />
        <div>
          <p className="font-display text-xl font-semibold">Stress check-in</p>
          <p className="text-sm text-soft">There’s no wrong answer.</p>
        </div>
      </div>
      <p className="text-sm font-semibold mb-3">How stressed do you feel?</p>
      <div className="grid grid-cols-3 gap-2 mb-4">
        {labels.map((l, i) => (
          <button key={l} onClick={() => onSave({ stress_level: i + 1 })} aria-pressed={level === i + 1} className={cn('chip py-3', level === i + 1 && 'gradient-bloom text-white border-transparent')}>{l}</button>
        ))}
      </div>
      {level >= 4 && (
        <div className="rounded-2xl p-4 text-sm" style={{ background: 'rgb(var(--accent) / 0.1)' }}>
          <p className="font-semibold mb-1">A gentle moment for you</p>
          <p className="text-soft">Try five slow breaths: in for 4, out for 6. Your nervous system will thank you.</p>
        </div>
      )}
    </Card>
  );
}

// ---------- Symptom section (shared on every log page) ----------
function SymptomSection({ symptomLog, saving, onSave }: { symptomLog: SymptomLog | null; saving: boolean; onSave: (s: Record<string, number>, n?: string) => void }) {
  const [symptoms, setSymptoms] = useState<Record<string, number>>(symptomLog?.symptoms ?? {});
  const [notes, setNotes] = useState(symptomLog?.notes ?? '');

  useEffect(() => {
    setSymptoms(symptomLog?.symptoms ?? {});
    setNotes(symptomLog?.notes ?? '');
  }, [symptomLog]);

  function setSeverity(sym: string, sev: number) {
    const next = { ...symptoms };
    if (next[sym] === sev) delete next[sym]; else next[sym] = sev;
    setSymptoms(next);
  }

  return (
    <Card className="mt-5">
      <div className="flex items-center gap-2 mb-3">
        <Smile size={18} style={{ color: 'rgb(var(--primary))' }} />
        <p className="font-semibold text-sm">Symptoms today <span className="text-faint font-normal">(optional)</span></p>
      </div>
      <div className="space-y-2.5">
        {SYMPTOMS.slice(0, 8).map((s) => (
          <div key={s} className="flex items-center justify-between gap-3">
            <span className="text-sm flex-1">{s}</span>
            <div className="flex gap-1">
              {[1, 2, 3].map((sev) => (
                <button key={sev} onClick={() => setSeverity(s, sev)} aria-label={`${s} severity ${sev}`}
                  className={cn('h-7 w-7 rounded-lg border transition', symptoms[s] === sev ? 'gradient-bloom border-transparent text-white' : 'border-soft')}
                  style={symptoms[s] >= sev && symptoms[s] !== sev ? { background: 'rgb(var(--primary) / 0.2)' } : {}}>
                  <span className="text-xs">{sev}</span>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
      <textarea className="input mt-3 min-h-[70px] resize-none" placeholder="Anything else worth noting?" value={notes} onChange={(e) => setNotes(e.target.value)} />
      <Button fullWidth className="mt-3" onClick={() => onSave(symptoms, notes)} disabled={saving}>
        <Check size={18} /> Save symptoms
      </Button>
    </Card>
  );
}
