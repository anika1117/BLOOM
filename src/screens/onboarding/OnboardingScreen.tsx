import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useNav } from '@/context/NavContext';
import { useToast } from '@/components/ui/Toast';
import { useTheme } from '@/context/ThemeContext';
import { Logo } from '@/components/ui/Logo';
import { Button } from '@/components/ui/Button';
import { Stepper, Segmented } from '@/components/ui/Controls';
import { completeOnboarding } from '@/lib/api';
import type { OnboardingData, DiagnosisStatus, Diet, ActivityLevel, Theme, HydrationUnit, EggPref } from '@/lib/types';
import { DIAGNOSIS_OPTIONS, DIET_OPTIONS, ACTIVITY_LEVELS, SYMPTOMS, GOALS } from '@/lib/constants';
import { EXERCISE_TYPES } from '@/lib/moduleData';
import {
  ArrowLeft, ArrowRight, ShieldCheck, User, HeartPulse, Salad, Target,
  Bell, Palette, Check, Lock, Info, Droplets, Dumbbell,
} from 'lucide-react';
import { cn } from '@/lib/cn';

const STEPS = ['Consent', 'About you', 'Your PCOS', 'Lifestyle', 'Goals', 'Personalise', 'Reminders', 'Theme'];

export function OnboardingScreen() {
  const { user, refreshProfile } = useAuth();
  const { navigate } = useNav();
  const { toast } = useToast();
  const { theme, setTheme } = useTheme();
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [data, setData] = useState<OnboardingData>({
    full_name: '',
    age: null, height_cm: null, weight_kg: null,
    diagnosis_status: 'suspected', cycle_length_days: 28,
    symptoms: [], diet: null, eats_eggs: null, activity_level: null, sleep_hours: null,
    goals: [], notification_prefs: { daily: true, reminders: true, cycle: true, insights: true },
    theme,
    hydration_unit: 'glasses', hydration_goal_ml: 2500,
    protein_goal_g: 75, goal_weight_kg: null, preferred_exercise: 'walk',
    preferred_wake_time: null, preferred_sleep_time: null,
    language: 'en', reminders_enabled: true, reminder_frequency: 'balanced',
  });

  const update = (patch: Partial<OnboardingData>) => setData((d) => ({ ...d, ...patch }));

  function next() {
    if (step < STEPS.length - 1) setStep((s) => s + 1);
    else finish();
  }
  function prev() { if (step > 0) setStep((s) => s - 1); else navigate('/welcome'); }

  async function finish() {
    if (!user) return;
    setBusy(true);
    try {
      await completeOnboarding(user.id, { ...data, theme, starting_weight_kg: data.weight_kg });
      await refreshProfile();
      toast('Your bloom begins now 🌸', 'success');
      navigate('/home');
    } catch (e) {
      console.error(e);
      toast('Could not save — please try again', 'error');
    } finally {
      setBusy(false);
    }
  }

  const canAdvance = (() => {
    if (step === 1) return data.full_name.trim().length > 0 && !!data.age && !!data.height_cm && !!data.weight_kg;
    if (step === 3) return !!data.diet && data.eats_eggs !== null && !!data.activity_level;
    return true;
  })();

  // Auto-calculate protein goal from weight when weight is set
  useEffect(() => {
    if (data.weight_kg && data.weight_kg > 0) {
      const calc = Math.round(data.weight_kg * 1);
      if (calc !== data.protein_goal_g) update({ protein_goal_g: calc });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data.weight_kg]);

  return (
    <div className="min-h-screen gradient-sky flex flex-col">
      <div className="safe-top px-5 pt-6">
        <div className="flex items-center justify-between mb-5">
          <button onClick={prev} aria-label="Back" className="tap-target rounded-full p-2 hover:bg-[rgb(var(--bg-soft))] transition">
            <ArrowLeft size={22} />
          </button>
          <Logo size={30} />
          <button onClick={() => { if (step >= 1) { finish(); } }} className="text-xs text-soft hover:underline tap-target px-2">
            {step >= 1 ? 'Skip for now' : ''}
          </button>
        </div>
        <Stepper steps={STEPS.map((s) => ({ label: s }))} current={step} />
      </div>

      <div className="flex-1 px-6 py-6 max-w-md w-full mx-auto overflow-y-auto no-scrollbar">
        <div key={step} className="animate-fade-up">
          {step === 0 && <ConsentStep data={data} update={update} />}
          {step === 1 && <PersonalStep data={data} update={update} />}
          {step === 2 && <PcosStep data={data} update={update} />}
          {step === 3 && <LifestyleStep data={data} update={update} />}
          {step === 4 && <GoalsStep data={data} update={update} />}
          {step === 5 && <PersonaliseStep data={data} update={update} />}
          {step === 6 && <NotificationsStep data={data} update={update} />}
          {step === 7 && <ThemeStep theme={theme} setTheme={setTheme} />}
        </div>
      </div>

      <div className="px-6 pb-10 safe-bottom pt-2 max-w-md w-full mx-auto">
        <Button fullWidth onClick={next} disabled={!canAdvance || (busy && step === STEPS.length - 1)}>
          {step === STEPS.length - 1 ? (busy ? 'Saving your bloom…' : 'Enter Bloom') : 'Continue'}
          {step < STEPS.length - 1 && <ArrowRight size={18} />}
        </Button>
      </div>
    </div>
  );
}

// ---------- Step: Consent ----------
function ConsentStep({ data, update }: { data: OnboardingData; update: (p: Partial<OnboardingData>) => void }) {
  const [agree, setAgree] = useState(false);
  return (
    <div>
      <StepHead icon={<ShieldCheck />} title="Your privacy, protected" subtitle="Bloom is built on trust. Let’s get clear on how we treat your data." />
      <div className="space-y-3 mt-6">
        {[
          { icon: Lock, t: 'Your data is encrypted', d: 'Only you can see your logs, cycle and habits. Not even our team reads your personal entries.' },
          { icon: HeartPulse, t: 'Bloom is not a medical device', d: 'We offer evidence-based guidance and encouragement — never a diagnosis. Always consult your doctor for medical decisions.' },
          { icon: Info, t: 'You’re in control', d: 'Export or delete your data anytime. No selling, no sharing, ever.' },
        ].map((r) => (
          <div key={r.t} className="card p-4 flex gap-3">
            <div className="grid place-items-center h-10 w-10 rounded-xl shrink-0" style={{ background: 'rgb(var(--accent) / 0.12)', color: 'rgb(var(--accent))' }}>
              <r.icon size={20} />
            </div>
            <div>
              <p className="font-semibold text-sm">{r.t}</p>
              <p className="text-xs text-soft mt-0.5">{r.d}</p>
            </div>
          </div>
        ))}
      </div>
      <button
        onClick={() => { setAgree(true); update({}); }}
        className={cn('chip w-full mt-5 flex items-center justify-center gap-2 py-3.5', agree && '')}
        aria-pressed={agree}
      >
        <Check size={16} /> I understand and agree
      </button>
      <p className="text-xs text-faint text-center mt-3">
        We’ll never share your data. See our Privacy section in Settings anytime.
      </p>
      {void data}
    </div>
  );
}

// ---------- Step: Personal info ----------
function PersonalStep({ data, update }: { data: OnboardingData; update: (p: Partial<OnboardingData>) => void }) {
  return (
    <div>
      <StepHead icon={<User />} title="A little about you" subtitle="This helps Bloom personalise your targets. You can change it anytime." />
      <div className="space-y-4 mt-6">
        <LabeledInput label="Your name" hint="So we can greet you warmly.">
          <input className="input" placeholder="e.g. Aanya" value={data.full_name} onChange={(e) => update({ full_name: e.target.value })} autoComplete="name" />
        </LabeledInput>
        <LabeledInput label="Age" hint="Used to tailor guidance.">
          <input className="input" type="number" inputMode="numeric" placeholder="e.g. 21" min={13} max={60} value={data.age ?? ''} onChange={(e) => update({ age: e.target.value ? Number(e.target.value) : null })} />
        </LabeledInput>
        <div className="grid grid-cols-2 gap-3">
          <LabeledInput label="Height (cm)">
            <input className="input" type="number" inputMode="numeric" placeholder="165" value={data.height_cm ?? ''} onChange={(e) => update({ height_cm: e.target.value ? Number(e.target.value) : null })} />
          </LabeledInput>
          <LabeledInput label="Weight (kg)">
            <input className="input" type="number" inputMode="decimal" placeholder="62" value={data.weight_kg ?? ''} onChange={(e) => update({ weight_kg: e.target.value ? Number(e.target.value) : null })} />
          </LabeledInput>
        </div>
        <p className="text-xs text-faint">We use these to suggest gentle, realistic targets — never to judge.</p>
      </div>
    </div>
  );
}

// ---------- Step: PCOS info ----------
function PcosStep({ data, update }: { data: OnboardingData; update: (p: Partial<OnboardingData>) => void }) {
  const toggleSymptom = (s: string) => {
    const has = data.symptoms.includes(s);
    update({ symptoms: has ? data.symptoms.filter((x) => x !== s) : [...data.symptoms, s] });
  };
  return (
    <div>
      <StepHead icon={<HeartPulse />} title="Your PCOS experience" subtitle="This shapes the insights and encouragement you’ll see." />
      <div className="mt-6 space-y-4">
        <div>
          <p className="text-sm font-semibold mb-2">Where are you with your diagnosis?</p>
          <div className="space-y-2">
            {DIAGNOSIS_OPTIONS.map((o) => (
              <OptionRow key={o.id} selected={data.diagnosis_status === o.id} onClick={() => update({ diagnosis_status: o.id as DiagnosisStatus })} title={o.label} desc={o.desc} />
            ))}
          </div>
        </div>
        <LabeledInput label="Typical cycle length (days)" hint="If irregular, give your best guess. You can refine it later.">
          <input className="input" type="number" inputMode="numeric" placeholder="e.g. 28" min={15} max={90} value={data.cycle_length_days ?? ''} onChange={(e) => update({ cycle_length_days: e.target.value ? Number(e.target.value) : null })} />
        </LabeledInput>
        <div>
          <p className="text-sm font-semibold mb-2">Symptoms you notice <span className="text-faint font-normal">(optional)</span></p>
          <div className="flex flex-wrap gap-2">
            {SYMPTOMS.map((s) => (
              <button key={s} className="chip" aria-pressed={data.symptoms.includes(s)} onClick={() => toggleSymptom(s)}>{s}</button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ---------- Step: Lifestyle ----------
function LifestyleStep({ data, update }: { data: OnboardingData; update: (p: Partial<OnboardingData>) => void }) {
  return (
    <div>
      <StepHead icon={<Salad />} title="Your lifestyle" subtitle="We use this to suggest achievable, kind targets." />
      <div className="mt-6 space-y-5">
        <div>
          <p className="text-sm font-semibold mb-2">What best describes your food preference?</p>
          <p className="text-xs text-faint mb-2">Bloom personalises every recipe and food suggestion around this.</p>
          <div className="grid grid-cols-2 gap-2">
            {[
              { id: 'vegetarian', label: 'Vegetarian', emoji: '🥗' },
              { id: 'non_vegetarian', label: 'Non-Vegetarian', emoji: '🍽️' },
            ].map((d) => (
              <button key={d.id} onClick={() => update({ diet: d.id as Diet })} aria-pressed={data.diet === d.id}
                className={cn('chip flex flex-col items-center gap-1 py-4', data.diet === d.id && 'ring-2 ring-[rgb(var(--primary))]')}>
                <span className="text-2xl">{d.emoji}</span>
                <span className="text-xs">{d.label}</span>
              </button>
            ))}
          </div>
          {data.diet === 'non_vegetarian' && (
            <p className="text-xs text-faint mt-2">You’ll see both vegetarian and non-vegetarian options — never meat alone.</p>
          )}
        </div>
        <div>
          <p className="text-sm font-semibold mb-2">Do you eat eggs?</p>
          <div className="grid grid-cols-2 gap-2">
            {[
              { id: 'yes', label: 'Yes', emoji: '🥚' },
              { id: 'no', label: 'No', emoji: '🚫' },
            ].map((e) => (
              <button key={e.id} onClick={() => update({ eats_eggs: e.id as EggPref })} aria-pressed={data.eats_eggs === e.id}
                className={cn('chip flex flex-col items-center gap-1 py-4', data.eats_eggs === e.id && 'ring-2 ring-[rgb(var(--primary))]')}>
                <span className="text-2xl">{e.emoji}</span>
                <span className="text-xs">{e.label}</span>
              </button>
            ))}
          </div>
          <p className="text-xs text-faint mt-2">Asked for every preference — egg recipes are hidden completely if you choose no.</p>
        </div>
        <div>
          <p className="text-sm font-semibold mb-2">Activity level</p>
          <div className="space-y-2">
            {ACTIVITY_LEVELS.map((a) => (
              <OptionRow key={a.id} selected={data.activity_level === a.id} onClick={() => update({ activity_level: a.id as ActivityLevel })} title={a.label} desc={a.desc} />
            ))}
          </div>
        </div>
        <LabeledInput label="Average sleep (hours)" hint="We’ll help you protect this — it shapes your hormones.">
          <input className="input" type="number" inputMode="decimal" placeholder="e.g. 7" min={0} max={14} step={0.5} value={data.sleep_hours ?? ''} onChange={(e) => update({ sleep_hours: e.target.value ? Number(e.target.value) : null })} />
        </LabeledInput>
      </div>
    </div>
  );
}

// ---------- Step: Goals ----------
function GoalsStep({ data, update }: { data: OnboardingData; update: (p: Partial<OnboardingData>) => void }) {
  const toggle = (id: string) => {
    const has = data.goals.includes(id);
    update({ goals: has ? data.goals.filter((x) => x !== id) : [...data.goals, id] });
  };
  return (
    <div>
      <StepHead icon={<Target />} title="What matters to you?" subtitle="Choose as many as you like. Bloom will gently support each one." />
      <div className="grid grid-cols-2 gap-2.5 mt-6">
        {GOALS.map((g) => (
          <button key={g.id} onClick={() => toggle(g.id)} aria-pressed={data.goals.includes(g.id)}
            className={cn('card p-4 text-left flex flex-col gap-2 min-h-[110px] transition-all', data.goals.includes(g.id) && 'ring-2 ring-[rgb(var(--primary))] shadow-soft')}>
            <div className="flex items-center justify-between">
              <span className="text-xl">{goalEmoji(g.id)}</span>
              {data.goals.includes(g.id) && <Check size={16} style={{ color: 'rgb(var(--primary))' }} />}
            </div>
            <span className="text-sm font-semibold text-balance">{g.label}</span>
          </button>
        ))}
      </div>
      <p className="text-xs text-faint mt-4 text-center">You can refine these any time in Settings.</p>
    </div>
  );
}

// ---------- Step: Personalise (hydration unit, protein goal, exercise) ----------
function PersonaliseStep({ data, update }: { data: OnboardingData; update: (p: Partial<OnboardingData>) => void }) {
  return (
    <div>
      <StepHead icon={<Droplets />} title="Personalise your targets" subtitle="We’ll tailor your hydration and protein goals. You can adjust these anytime." />
      <div className="mt-6 space-y-5">
        {/* Hydration unit + goal */}
        <div>
          <p className="text-sm font-semibold mb-2">How do you like to track water?</p>
          <div className="grid grid-cols-3 gap-2 mb-3">
            {([
              { id: 'glasses', label: 'Glasses', emoji: '🥛' },
              { id: 'ml', label: 'Millilitres', emoji: '💧' },
              { id: 'litres', label: 'Litres', emoji: '🚰' },
            ] as { id: HydrationUnit; label: string; emoji: string }[]).map((u) => (
              <button key={u.id} onClick={() => update({ hydration_unit: u.id })} aria-pressed={data.hydration_unit === u.id}
                className={cn('chip flex flex-col items-center gap-1 py-4')}>
                <span className="text-2xl">{u.emoji}</span>
                <span className="text-xs">{u.label}</span>
              </button>
            ))}
          </div>
          <LabeledInput label="Daily hydration goal" hint="Default is 4 litres. Adjust to what feels right for you.">
            <div className="flex items-center gap-3">
              <input className="input" type="number" inputMode="numeric" value={data.hydration_goal_ml / 1000} onChange={(e) => update({ hydration_goal_ml: Number(e.target.value) * 1000 })} step={0.5} min={1} max={6} />
              <span className="text-sm font-semibold text-soft">litres/day</span>
            </div>
          </LabeledInput>
        </div>

        {/* Protein goal */}
        <LabeledInput label="Daily protein goal" hint={`Based on your weight (${data.weight_kg ?? '—'} kg × 1g). Adjust if needed.`}>
          <div className="flex items-center gap-3">
            <input className="input" type="number" inputMode="numeric" value={data.protein_goal_g} onChange={(e) => update({ protein_goal_g: Number(e.target.value) })} min={30} max={200} />
            <span className="text-sm font-semibold text-soft">g/day</span>
          </div>
        </LabeledInput>

        {/* Preferred exercise */}
        <div>
          <p className="text-sm font-semibold mb-2">Your favourite way to move</p>
          <div className="flex flex-wrap gap-2">
            {EXERCISE_TYPES.map((e) => (
              <button key={e.id} onClick={() => update({ preferred_exercise: e.id })} aria-pressed={data.preferred_exercise === e.id}
                className="chip flex items-center gap-1.5">
                <span>{e.emoji}</span> {e.label}
              </button>
            ))}
          </div>
        </div>

        {/* Goal weight (optional) */}
        <LabeledInput label="Goal weight (kg)" hint="Optional — only if weight is part of your goals.">
          <input className="input" type="number" inputMode="decimal" placeholder="e.g. 58" value={data.goal_weight_kg ?? ''} onChange={(e) => update({ goal_weight_kg: e.target.value ? Number(e.target.value) : null })} />
        </LabeledInput>

        {/* Preferred wake / sleep times */}
        <div className="grid grid-cols-2 gap-3">
          <LabeledInput label="Preferred wake time" hint="For smarter morning reminders.">
            <input className="input" type="time" value={data.preferred_wake_time ?? ''} onChange={(e) => update({ preferred_wake_time: e.target.value || null })} />
          </LabeledInput>
          <LabeledInput label="Preferred sleep time" hint="For gentle bedtime reminders.">
            <input className="input" type="time" value={data.preferred_sleep_time ?? ''} onChange={(e) => update({ preferred_sleep_time: e.target.value || null })} />
          </LabeledInput>
        </div>
      </div>
    </div>
  );
}

// ---------- Step: Notifications ----------
function NotificationsStep({ data, update }: { data: OnboardingData; update: (p: Partial<OnboardingData>) => void }) {
  const prefs = data.notification_prefs;
  const set = (k: string, v: boolean) => update({ notification_prefs: { ...prefs, [k]: v } });
  const items = [
    { k: 'daily', t: 'Daily wellness check-in', d: 'A gentle nudge to log your day' },
    { k: 'reminders', t: 'Hydration & medication', d: 'Kind reminders through the day' },
    { k: 'cycle', t: 'Cycle updates', d: 'Period approaching & phase shifts' },
    { k: 'insights', t: 'Weekly insights', d: 'Your Sunday summary and a new tip' },
  ];
  return (
    <div>
      <StepHead icon={<Bell />} title="How should Bloom reach you?" subtitle="Reminders are gentle and never shame. Toggle what feels right." />
      <div className="mt-6 space-y-2.5">
        {items.map((it) => (
          <div key={it.k} className="card p-4 flex items-center justify-between">
            <div>
              <p className="font-semibold text-sm">{it.t}</p>
              <p className="text-xs text-soft mt-0.5">{it.d}</p>
            </div>
            <Toggle on={!!prefs[it.k]} onToggle={() => set(it.k, !prefs[it.k])} />
          </div>
        ))}
      </div>
    </div>
  );
}

// ---------- Step: Theme ----------
function ThemeStep({ theme, setTheme }: { theme: Theme; setTheme: (t: Theme) => void }) {
  return (
    <div>
      <StepHead icon={<Palette />} title="Choose your light" subtitle="Switch between calm light and restful dark — anytime." />
      <div className="grid grid-cols-2 gap-3 mt-6">
        {(['light', 'dark'] as Theme[]).map((t) => (
          <button key={t} onClick={() => setTheme(t)} aria-pressed={theme === t}
            className={cn('rounded-3xl p-4 border transition-all', theme === t ? 'border-[rgb(var(--primary))] ring-2 ring-[rgb(var(--primary))]' : 'border-soft')}>
            <div className={cn('h-28 rounded-2xl mb-3 flex flex-col p-3', t === 'light' ? 'bg-pink-50' : 'bg-ink-900')}>
              <div className={cn('h-2 w-10 rounded-full mb-1.5', t === 'light' ? 'bg-pink-300' : 'bg-lavender-400')} />
              <div className={cn('h-2 w-16 rounded-full mb-1', t === 'light' ? 'bg-pink-200' : 'bg-ink-600')} />
              <div className={cn('h-8 w-full rounded-xl mt-auto', t === 'light' ? 'bg-white shadow' : 'bg-ink-700')} />
            </div>
            <span className="font-semibold text-sm capitalize">{t === 'light' ? 'Light' : 'Dark'}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

// ---------- shared bits ----------
function StepHead({ icon, title, subtitle }: { icon: React.ReactNode; title: string; subtitle: string }) {
  return (
    <div>
      <div className="grid place-items-center h-14 w-14 rounded-2xl gradient-bloom text-white shadow-soft mb-4 animate-pop">
        <span className="[&>svg]:!h-6 [&>svg]:!w-6">{icon}</span>
      </div>
      <h1 className="font-display text-2xl font-semibold tracking-tight text-balance">{title}</h1>
      <p className="text-soft mt-1.5 text-sm text-balance">{subtitle}</p>
    </div>
  );
}

function LabeledInput({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-sm font-semibold">{label}</span>
      {hint && <span className="block text-xs text-soft mt-0.5 mb-1.5">{hint}</span>}
      <div className={hint ? '' : 'mt-1.5'}>{children}</div>
    </label>
  );
}

function OptionRow({ selected, onClick, title, desc }: { selected: boolean; onClick: () => void; title: string; desc: string }) {
  return (
    <button onClick={onClick} aria-pressed={selected}
      className={cn('card p-4 text-left flex items-center gap-3 w-full transition-all', selected && 'ring-2 ring-[rgb(var(--primary))]')}>
      <div className={cn('grid place-items-center h-6 w-6 rounded-full border-2 shrink-0 transition', selected ? 'border-transparent gradient-bloom' : 'border-[rgb(var(--border))]')}>
        {selected && <Check size={14} className="text-white" />}
      </div>
      <div>
        <p className="font-semibold text-sm">{title}</p>
        <p className="text-xs text-soft mt-0.5">{desc}</p>
      </div>
    </button>
  );
}

function Toggle({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  return (
    <button onClick={onToggle} role="switch" aria-checked={on} aria-label="Toggle"
      className={cn('relative h-7 w-12 rounded-full transition-colors duration-300 tap-target', on ? 'gradient-bloom' : 'bg-[rgb(var(--border))]')}>
      <span className={cn('absolute top-1 left-1 h-5 w-5 rounded-full bg-white shadow transition-transform duration-300 ease-bloom', on && 'translate-x-5')} />
    </button>
  );
}

function goalEmoji(id: string): string {
  return {
    lose_weight: '📉', maintain_weight: '⚖️', gain_weight: '📈',
    improve_energy: '⚡', cycle_regularity: '🌸', reduce_symptoms: '💗',
  }[id] || '✨';
}
