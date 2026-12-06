import { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useNav } from '@/context/NavContext';
import { useTheme } from '@/context/ThemeContext';
import { useToast } from '@/components/ui/Toast';
import { updateProfile, logWeight } from '@/lib/api';
import type { Theme, Profile, ReminderFrequency, Diet } from '@/lib/types';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Sheet } from '@/components/ui/Sheet';
import { Segmented } from '@/components/ui/Controls';
import {
  ArrowLeft, Eye, Bell, Shield, HelpCircle, MessageSquare,
  Info, Moon, Sun, Type, Zap, LogOut, ChevronRight, Check, Search, Lock, Utensils,
} from 'lucide-react';
import { cn } from '@/lib/cn';

export function SettingsScreen() {
  const { user, profile, signOut, refreshProfile } = useAuth();
  const { back, navigate } = useNav();
  const { toast } = useToast();
  const { theme, setTheme, largeText, setLargeText, reduceMotion, setReduceMotion, highContrast, setHighContrast } = useTheme();
  const [sheet, setSheet] = useState<null | 'profile' | 'diet' | 'notifications' | 'privacy' | 'help' | 'feedback' | 'about'>(null);

  return (
    <div className="px-5 pt-6 pb-28 max-w-2xl mx-auto">
      <div className="flex items-center gap-3 mb-5">
        <button onClick={back} aria-label="Back" className="tap-target rounded-full p-2 hover:bg-[rgb(var(--bg-soft))] transition"><ArrowLeft size={22} /></button>
        <h1 className="font-display text-2xl font-semibold tracking-tight">Settings</h1>
      </div>

      {/* Profile card */}
      <Card className="mb-5 flex items-center gap-4">
        <div className="grid place-items-center h-14 w-14 rounded-2xl gradient-bloom text-white font-display text-xl font-bold shadow-soft">
          {(profile?.full_name || '?').charAt(0).toUpperCase()}
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-semibold">{profile?.full_name || 'Your name'}</p>
          <p className="text-xs text-soft truncate">{user?.email}</p>
        </div>
        <button onClick={() => setSheet('profile')} className="tap-target text-xs font-semibold text-[rgb(var(--primary))]">Edit</button>
      </Card>

      {/* Theme */}
      <Section title="Appearance">
        <Row icon={theme === 'dark' ? <Moon /> : <Sun />} title="Theme">
          <Segmented<Theme>
            options={[{ id: 'light', label: 'Light' }, { id: 'dark', label: 'Dark' }]}
            value={theme}
            onChange={setTheme}
            className="w-40"
          />
        </Row>
      </Section>

      {/* Accessibility */}
      <Section title="Accessibility">
        <ToggleRow icon={<Type />} title="Larger text" desc="Easier reading" on={largeText} onToggle={() => setLargeText(!largeText)} />
        <ToggleRow icon={<Zap />} title="Reduce motion" desc="Fewer animations" on={reduceMotion} onToggle={() => setReduceMotion(!reduceMotion)} />
        <ToggleRow icon={<Eye />} title="Higher contrast" desc="Stronger colour separation" on={highContrast} onToggle={() => setHighContrast(!highContrast)} />
      </Section>

      {/* Food preferences */}
      <Section title="Food preferences">
        <button onClick={() => setSheet('diet')} className="w-full">
          <Row
            icon={<Utensils />}
            title="Diet & eggs"
            desc={
              profile?.diet === 'non_vegetarian'
                ? `Non-vegetarian · ${profile?.eats_eggs === true ? 'eats eggs' : 'no eggs'}`
                : `${profile?.diet === 'vegan' ? 'Vegan' : 'Vegetarian'} · ${profile?.eats_eggs === true ? 'eats eggs' : 'no eggs'}`
            }
            chevron
          />
        </button>
      </Section>

      {/* Notifications */}
      <Section title="Notifications">
        <button onClick={() => setSheet('notifications')} className="w-full">
          <Row icon={<Bell />} title="Notification preferences" chevron />
        </button>
      </Section>

      {/* Privacy & data */}
      <Section title="Privacy & data">
        <button onClick={() => setSheet('privacy')} className="w-full">
          <Row icon={<Shield />} title="Privacy" chevron />
        </button>
        <button onClick={() => navigate('/calendar')} className="w-full">
          <Row icon={<Search />} title="Your data" desc="View your calendar history" chevron />
        </button>
      </Section>

      {/* Support */}
      <Section title="Support">
        <button onClick={() => setSheet('help')} className="w-full"><Row icon={<HelpCircle />} title="Help & FAQ" chevron /></button>
        <button onClick={() => setSheet('feedback')} className="w-full"><Row icon={<MessageSquare />} title="Send feedback" chevron /></button>
        <button onClick={() => setSheet('about')} className="w-full"><Row icon={<Info />} title="About Bloom" chevron /></button>
      </Section>

      <Button variant="ghost" fullWidth className="mt-5" onClick={async () => { await signOut(); navigate('/welcome'); }}>
        <LogOut size={18} /> Sign out
      </Button>

      <p className="text-center text-xs text-faint mt-6">Bloom v1.0 · Made with care 🌸</p>

      {sheet === 'profile' && <ProfileSheet profile={profile} onClose={() => setSheet(null)} onSave={async (p) => { if (!user) return; try { const updates: Record<string, unknown> = { ...p }; if (p.weight_kg != null && p.weight_kg !== profile?.weight_kg) { await logWeight(user.id, p.weight_kg); if (!profile?.starting_weight_kg) updates.starting_weight_kg = p.weight_kg; } await updateProfile(user.id, updates); await refreshProfile(); toast('Profile updated', 'success'); setSheet(null); } catch (e) { console.error(e); toast('Could not save profile — please try again', 'error'); } }} />}
      {sheet === 'notifications' && <NotificationsSheet profile={profile} onClose={() => setSheet(null)} onSave={async (prefs, enabled, freq) => { if (!user) return; try { await updateProfile(user.id, { notification_prefs: prefs, reminders_enabled: enabled, reminder_frequency: freq }); await refreshProfile(); toast('Preferences saved', 'success'); setSheet(null); } catch (e) { console.error(e); toast('Could not save preferences — please try again', 'error'); } }} />}
      {sheet === 'diet' && <DietSheet profile={profile} onClose={() => setSheet(null)} onSave={async (d, eggs) => { if (!user) return; try { await updateProfile(user.id, { diet: d, eats_eggs: eggs }); await refreshProfile(); toast('Food preferences saved — your recipes and suggestions will reflect this', 'success'); setSheet(null); } catch (e) { console.error(e); toast('Could not save food preferences — please try again', 'error'); } }} />}
      {sheet === 'privacy' && <InfoSheet title="Your privacy" onClose={() => setSheet(null)} icon={<Lock />} sections={PRIVACY_SECTIONS} />}
      {sheet === 'help' && <InfoSheet title="Help & FAQ" onClose={() => setSheet(null)} icon={<HelpCircle />} sections={HELP_SECTIONS} />}
      {sheet === 'feedback' && <FeedbackSheet onClose={() => setSheet(null)} onSubmit={() => { toast('Thank you — your note helps Bloom grow 🌸', 'success'); setSheet(null); }} />}
      {sheet === 'about' && <InfoSheet title="About Bloom" onClose={() => setSheet(null)} icon={<Info />} sections={ABOUT_SECTIONS} />}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mb-5">
      <p className="text-xs font-semibold uppercase tracking-wide text-faint mb-2 px-1">{title}</p>
      <Card className="divide-y divide-[rgb(var(--border) / 0.5)] overflow-hidden">
        {children}
      </Card>
    </div>
  );
}

function Row({ icon, title, desc, children, chevron }: { icon: React.ReactNode; title: string; desc?: string; children?: React.ReactNode; chevron?: boolean }) {
  return (
    <div className="flex items-center gap-3 p-4">
      <span className="grid place-items-center h-9 w-9 rounded-xl bg-[rgb(var(--surface-2))] text-soft shrink-0 [&>svg]:!h-5 [&>svg]:!w-5">{icon}</span>
      <div className="flex-1 min-w-0 text-left">
        <p className="font-semibold text-sm">{title}</p>
        {desc && <p className="text-xs text-soft">{desc}</p>}
      </div>
      {children}
      {chevron && <ChevronRight size={18} className="text-faint shrink-0" />}
    </div>
  );
}

function ToggleRow({ icon, title, desc, on, onToggle }: { icon: React.ReactNode; title: string; desc?: string; on: boolean; onToggle: () => void }) {
  return (
    <div className="flex items-center gap-3 p-4">
      <span className="grid place-items-center h-9 w-9 rounded-xl bg-[rgb(var(--surface-2))] text-soft shrink-0 [&>svg]:!h-5 [&>svg]:!w-5">{icon}</span>
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-sm">{title}</p>
        {desc && <p className="text-xs text-soft">{desc}</p>}
      </div>
      <button onClick={onToggle} role="switch" aria-checked={on} aria-label={title} className={cn('relative h-7 w-12 rounded-full transition-colors duration-300 tap-target', on ? 'gradient-bloom' : 'bg-[rgb(var(--border))]')}>
        <span className={cn('absolute top-1 left-1 h-5 w-5 rounded-full bg-white shadow transition-transform duration-300 ease-bloom', on && 'translate-x-5')} />
      </button>
    </div>
  );
}

// ---------- Sheets ----------
function ProfileSheet({ profile, onClose, onSave }: { profile: Profile | null; onClose: () => void; onSave: (p: Partial<Profile>) => void }) {
  const [name, setName] = useState(profile?.full_name ?? '');
  const [age, setAge] = useState<string>(profile?.age != null ? String(profile.age) : '');
  const [height, setHeight] = useState<string>(profile?.height_cm != null ? String(profile.height_cm) : '');
  const [weight, setWeight] = useState<string>(profile?.weight_kg != null ? String(profile.weight_kg) : '');
  const [goalWeight, setGoalWeight] = useState<string>(profile?.goal_weight_kg != null ? String(profile.goal_weight_kg) : '');
  const [cycleLen, setCycleLen] = useState<string>(profile?.cycle_length_days != null ? String(profile.cycle_length_days) : '28');
  const [wakeTime, setWakeTime] = useState(profile?.preferred_wake_time ?? '');
  const [sleepTime, setSleepTime] = useState(profile?.preferred_sleep_time ?? '');

  return (
    <Sheet open onClose={onClose} title="Edit profile">
      <div className="space-y-4">
        <Field label="Name"><input className="input" value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Age"><input type="number" className="input" value={age} onChange={(e) => setAge(e.target.value)} /></Field>
          <Field label="Cycle length (days)"><input type="number" className="input" value={cycleLen} onChange={(e) => setCycleLen(e.target.value)} /></Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Height (cm)"><input type="number" className="input" value={height} onChange={(e) => setHeight(e.target.value)} /></Field>
          <Field label="Current weight (kg)"><input type="number" className="input" value={weight} onChange={(e) => setWeight(e.target.value)} /></Field>
        </div>
        <Field label="Goal weight (kg)"><input type="number" className="input" value={goalWeight} onChange={(e) => setGoalWeight(e.target.value)} placeholder="Optional" /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Preferred wake time"><input type="time" className="input" value={wakeTime} onChange={(e) => setWakeTime(e.target.value)} /></Field>
          <Field label="Preferred sleep time"><input type="time" className="input" value={sleepTime} onChange={(e) => setSleepTime(e.target.value)} /></Field>
        </div>
        <Button fullWidth onClick={() => onSave({
          full_name: name,
          age: age ? Number(age) : null,
          height_cm: height ? Number(height) : null,
          weight_kg: weight ? Number(weight) : null,
          goal_weight_kg: goalWeight ? Number(goalWeight) : null,
          cycle_length_days: cycleLen ? Number(cycleLen) : null,
          preferred_wake_time: wakeTime || null,
          preferred_sleep_time: sleepTime || null,
        })}>Save changes</Button>
      </div>
    </Sheet>
  );
}

function DietSheet({ profile, onClose, onSave }: { profile: Profile | null; onClose: () => void; onSave: (diet: Diet, eggs: boolean) => void }) {
  const [diet, setDiet] = useState<Diet>(profile?.diet === 'non_vegetarian' ? 'non_vegetarian' : 'vegetarian');
  const [eggs, setEggs] = useState<boolean>(profile?.eats_eggs ?? true);
  return (
    <Sheet open onClose={onClose} title="Food preferences">
      <div className="space-y-4">
        <div>
          <p className="text-sm font-semibold mb-2">What best describes your food preference?</p>
          <div className="grid grid-cols-2 gap-2">
            {([['vegetarian', '🥗 Vegetarian'], ['non_vegetarian', '🍽️ Non-vegetarian']] as [Diet, string][]).map(([id, label]) => (
              <button key={id} onClick={() => setDiet(id)} aria-pressed={diet === id}
                className={cn('chip py-3', diet === id && 'gradient-bloom text-white border-transparent')}>{label}</button>
            ))}
          </div>
          <p className="text-xs text-soft mt-2">
            {diet === 'vegetarian'
              ? 'You will never see meat, fish or egg-meat dishes — only vegetarian food.'
              : 'You will see both vegetarian and non-vegetarian options — never meat alone.'}
          </p>
        </div>
        <div>
          <p className="text-sm font-semibold mb-2">Do you eat eggs?</p>
          <div className="grid grid-cols-2 gap-2">
            {([[true, '🥚 Yes'], [false, '🚫 No']] as [boolean, string][]).map(([id, label]) => (
              <button key={String(id)} onClick={() => setEggs(id)} aria-pressed={eggs === id}
                className={cn('chip py-3', eggs === id && 'gradient-bloom text-white border-transparent')}>{label}</button>
            ))}
          </div>
          <p className="text-xs text-soft mt-2">
            {!eggs ? 'Egg recipes will be hidden everywhere in the app.' : 'Egg-based recipes will be included in your suggestions.'}
          </p>
        </div>
        <Button fullWidth onClick={() => onSave(diet, eggs)}><Check size={18} /> Save preferences</Button>
        <p className="text-xs text-faint text-center">Changing this never deletes your nutrition logs — it only changes what food content you see.</p>
      </div>
    </Sheet>
  );
}

function NotificationsSheet({ profile, onClose, onSave }: { profile: Profile | null; onClose: () => void; onSave: (prefs: Record<string, boolean>, enabled: boolean, freq: ReminderFrequency) => void }) {
  const [prefs, setPrefs] = useState<Record<string, boolean>>(profile?.notification_prefs ?? { daily: true, reminders: true, cycle: true, insights: true });
  const [enabled, setEnabled] = useState(profile?.reminders_enabled ?? true);
  const [freq, setFreq] = useState<ReminderFrequency>(profile?.reminder_frequency ?? 'balanced');
  const items = [
    { k: 'daily', t: 'Daily check-in', d: 'A gentle nudge to log your day' },
    { k: 'reminders', t: 'Hydration & medication', d: 'Kind reminders through the day' },
    { k: 'cycle', t: 'Cycle updates', d: 'Period approaching & phase shifts' },
    { k: 'insights', t: 'Weekly insights', d: 'Your Sunday summary and a new tip' },
  ];
  return (
    <Sheet open onClose={onClose} title="Notifications">
      <div className="space-y-4">
        <ToggleRow icon={<Bell />} title="Reminders enabled" desc="Master toggle for all notifications" on={enabled} onToggle={() => setEnabled(!enabled)} />
        <div>
          <p className="text-sm font-semibold mb-2">Reminder frequency</p>
          <div className="flex flex-wrap gap-2">
            {([['minimal', 'Minimal'], ['balanced', 'Balanced'], ['supportive', 'Supportive']] as [ReminderFrequency, string][]).map(([id, label]) => (
              <button key={id} className="chip" aria-pressed={freq === id} onClick={() => setFreq(id)}>{label}</button>
            ))}
          </div>
          <p className="text-xs text-soft mt-2">{freq === 'minimal' ? 'Few reminders, only the essentials.' : freq === 'balanced' ? 'A healthy rhythm of encouragement through the day.' : 'Gentle support throughout your day, every few hours.'}</p>
        </div>
        <div className="h-px bg-[rgb(var(--border) / 0.5)]" />
        <div className="space-y-2">
          {items.map((it) => (
            <div key={it.k} className="flex items-center justify-between p-3 rounded-2xl bg-[rgb(var(--surface-2))]">
              <div><p className="font-semibold text-sm">{it.t}</p><p className="text-xs text-soft">{it.d}</p></div>
              <button onClick={() => setPrefs((p) => ({ ...p, [it.k]: !p[it.k] }))} role="switch" aria-checked={prefs[it.k]} className={cn('relative h-7 w-12 rounded-full transition-colors duration-300 tap-target', prefs[it.k] ? 'gradient-bloom' : 'bg-[rgb(var(--border))]')}>
                <span className={cn('absolute top-1 left-1 h-5 w-5 rounded-full bg-white shadow transition-transform duration-300', prefs[it.k] && 'translate-x-5')} />
              </button>
            </div>
          ))}
        </div>
        <Button fullWidth onClick={() => onSave(prefs, enabled, freq)}>Save preferences</Button>
        <p className="text-xs text-faint text-center">Bloom never uses guilt or fear. If you ignore a reminder, we simply say: "Whenever you're ready, Bloom is here."</p>
      </div>
    </Sheet>
  );
}

function InfoSheet({ title, onClose, icon, sections }: { title: string; onClose: () => void; icon: React.ReactNode; sections: { t: string; d: string }[] }) {
  return (
    <Sheet open onClose={onClose} title={title}>
      <div className="space-y-4">
        <div className="grid place-items-center h-14 w-14 rounded-2xl gradient-bloom text-white mx-auto mb-2 [&>svg]:!h-7 [&>svg]:!w-7">{icon}</div>
        {sections.map((s) => (
          <div key={s.t}>
            <p className="font-semibold text-sm">{s.t}</p>
            <p className="text-sm text-soft mt-1">{s.d}</p>
          </div>
        ))}
      </div>
    </Sheet>
  );
}

function FeedbackSheet({ onClose, onSubmit }: { onClose: () => void; onSubmit: () => void }) {
  const [text, setText] = useState('');
  const [rating, setRating] = useState(0);
  return (
    <Sheet open onClose={onClose} title="Send feedback">
      <p className="text-sm text-soft mb-3">Tell us what’s working or what could feel kinder. We read every note.</p>
      <div className="flex gap-2 mb-4 justify-center">
        {['🌸', '🌷', '🌹', '🥀', '🌼'].map((e, i) => (
          <button key={i} onClick={() => setRating(i + 1)} aria-label={`Rate ${i + 1}`} className={cn('text-3xl p-2 rounded-2xl transition', rating === i + 1 ? 'bg-[rgb(var(--surface-2))] scale-110' : 'opacity-50 hover:opacity-100')}>{e}</button>
        ))}
      </div>
      <textarea className="input min-h-[120px] resize-none" placeholder="What’s on your mind?" value={text} onChange={(e) => setText(e.target.value)} />
      <Button fullWidth className="mt-4" onClick={onSubmit} disabled={!text.trim()}><Check size={18} /> Send feedback</Button>
    </Sheet>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block"><span className="text-sm font-semibold">{label}</span><div className="mt-1.5">{children}</div></label>;
}

const PRIVACY_SECTIONS = [
  { t: 'Your data is encrypted', d: 'Your logs, cycle entries, and habits are stored securely and visible only to you.' },
  { t: 'We never sell your data', d: 'Bloom does not sell, share, or use your personal health data for advertising — ever.' },
  { t: 'You are in control', d: 'You can request export or deletion of all your data at any time by contacting support.' },
  { t: 'Bloom is not a medical device', d: 'We provide education and encouragement, never diagnosis. Consult your doctor for medical decisions.' },
];

const HELP_SECTIONS = [
  { t: 'How do streaks work?', d: 'Your streak counts consecutive days you open Bloom. Miss a day and it resets — but every day is a fresh start, no shame.' },
  { t: 'Can I edit my logs?', d: 'Yes. Open any logging screen and update today’s numbers. Past days can be reviewed in the Calendar.' },
  { t: 'Is my health data private?', d: 'Completely. Only you can see your entries. See Privacy for full details.' },
  { t: 'Can Bloom diagnose PCOS?', d: 'No. Bloom offers evidence-based education and support, but it never replaces your healthcare provider.' },
  { t: 'How are targets set?', d: 'We use gentle defaults based on PCOS guidelines. Adjust them anytime as you learn your body.' },
];

const ABOUT_SECTIONS = [
  { t: 'Our mission', d: 'Bloom helps young women with PCOS build healthier habits, understand their bodies, and feel supported every day — through beautiful design and evidence-based guidance.' },
  { t: 'Evidence-based', d: 'Every insight is grounded in PCOS research on nutrition, movement, sleep, stress, and cycle health. We never invent medical advice.' },
  { t: 'Made with care', d: 'Bloom is designed to feel calming, rewarding, and genuinely useful — so you’ll want to return tomorrow.' },
  { t: 'Version', d: 'Bloom v1.0 — just the beginning of your bloom.' },
];
