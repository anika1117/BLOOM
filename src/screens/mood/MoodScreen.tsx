import { useCallback, useEffect, useMemo, useState, useRef } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useNav } from '@/context/NavContext';
import { useToast } from '@/components/ui/Toast';
import { fetchDailyLog, upsertDailyLog, fetchRecentLogs, fetchLogsRange, fetchWellnessSessions, logWellnessSession } from '@/lib/api';
import type { DailyLog, Mood, WellnessSession } from '@/lib/types';
import { MOODS } from '@/lib/constants';
import { BREATHING_EXERCISES, MEDITATIONS, STRETCH_ROUTINES, GROUNDING_EXERCISES, STRESS_QUOTES, BEDTIME_ROUTINES, type BreathingExercise, type MeditationItem, type StretchRoutine, type BedtimeRoutine } from '@/lib/moduleData';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Sheet } from '@/components/ui/Sheet';
import { ErrorState } from '@/components/ui/Feedback';
import { ArrowLeft, TrendingUp, Sparkles, Wind, Brain, Activity, Anchor, Quote, Check, Pause, Play, Moon, Heart } from 'lucide-react';
import { todayISO, dayLabel, isoDate, addDays, dailyPick, formatRelative } from '@/lib/utils';
import { cn } from '@/lib/cn';

export function MoodScreen() {
  const { user } = useAuth();
  const { back } = useNav();
  const { toast } = useToast();
  const [log, setLog] = useState<DailyLog | null>(null);
  const [recent, setRecent] = useState<DailyLog[]>([]);
  const [monthLogs, setMonthLogs] = useState<DailyLog[]>([]);
  const [sessions, setSessions] = useState<WellnessSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [activeTab, setActiveTab] = useState<'checkin' | 'trends' | 'calm'>('checkin');
  const [breathingExercise, setBreathingExercise] = useState<BreathingExercise | null>(null);
  const [meditation, setMeditation] = useState<MeditationItem | null>(null);
  const [stretch, setStretch] = useState<StretchRoutine | null>(null);
  const [bedtime, setBedtime] = useState<BedtimeRoutine | null>(null);
  const [completedSession, setCompletedSession] = useState<{ type: string; name: string; minutes: number } | null>(null);
  const [note, setNote] = useState('');
  const [savingMood, setSavingMood] = useState(false);
  const [savingSession, setSavingSession] = useState(false);

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setLoadError(false);
    try {
      const me = new Date();
      const ms = addDays(me, -29);
      const [l, r, s, month] = await Promise.all([
        fetchDailyLog(user.id),
        fetchRecentLogs(user.id, 14),
        fetchWellnessSessions(user.id),
        fetchLogsRange(user.id, isoDate(ms), isoDate(me)),
      ]);
      setLog(l);
      setRecent(r);
      setSessions(s);
      setMonthLogs(month);
    } catch (e) {
      console.error('mood load error', e);
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => { void load(); }, [load]);

  const mood = log?.mood;
  const existingNote = log?.mood_note ?? '';
  const dailyQuote = useMemo(() => dailyPick(STRESS_QUOTES, 'quote'), []);

  const weekMoods = recent.slice(0, 7).map((l) => l.mood).filter(Boolean) as string[];
  const moodCounts: Record<string, number> = {};
  weekMoods.forEach((m) => { moodCounts[m] = (moodCounts[m] || 0) + 1; });
  const monthMoods = monthLogs.map((l) => l.mood).filter(Boolean) as string[];
  const monthCounts: Record<string, number> = {};
  monthMoods.forEach((m) => { monthCounts[m] = (monthCounts[m] || 0) + 1; });

  // Today's recommendation for calm tab
  const recommendation = useMemo(() => {
    const lastLog = recent[0];
    const stressDays = recent.slice(0, 4).filter((l) => l.mood === 'stressed' || l.mood === 'anxious').length;
    if (stressDays >= 2) return { emoji: '🌿', text: 'Feeling stressed? Try a 3-minute Box Breathing exercise.', action: () => setBreathingExercise(BREATHING_EXERCISES[0]) };
    if (lastLog && (lastLog.sleep_hours ?? 0) < 6.5) return { emoji: '😴', text: 'You slept less yesterday. Try a relaxing Body Scan meditation tonight.', action: () => setMeditation(MEDITATIONS[0]) };
    if (lastLog && lastLog.mood === 'sad') return { emoji: '💗', text: 'A Loving Kindness meditation could bring some warmth today.', action: () => setMeditation(MEDITATIONS[1]) };
    return { emoji: '🧘‍♀️', text: 'A few minutes of deep breathing can centre you for the day ahead.', action: () => setBreathingExercise(BREATHING_EXERCISES[2]) };
  }, [recent]);

  // Wellness session stats
  const todaySessions = sessions.filter((s) => s.completed_at >= todayISO()).length;
  const weekSessions = sessions.filter((s) => s.completed_at >= isoDate(addDays(new Date(), -6))).length;
  const monthSessions = sessions.filter((s) => s.completed_at >= isoDate(addDays(new Date(), -29))).length;
  const totalMinutes = sessions.reduce((a, s) => a + s.duration_minutes, 0);
  const typeCounts: Record<string, number> = {};
  sessions.forEach((s) => { typeCounts[s.type] = (typeCounts[s.type] || 0) + 1; });
  const favType = Object.entries(typeCounts).sort((a, b) => b[1] - a[1])[0]?.[0];

  async function save(patch: Partial<DailyLog>, msg?: string): Promise<boolean> {
    if (!user || savingMood) return false;
    setSavingMood(true);
    try {
      const updated = await upsertDailyLog(user.id, todayISO(), patch);
      if (!updated) throw new Error('The daily log was not returned after saving.');
      setLog(updated);
      if (msg) toast(msg, 'success');
      return true;
    } catch (e) {
      console.error('mood save error', e);
      toast('Could not save your mood. Please try again.', 'error');
      return false;
    } finally {
      setSavingMood(false);
    }
  }

  function selectMood(m: typeof MOODS[0]) {
    save({ mood: m.id as Mood, mood_note: note || existingNote }, 'Mood logged — thank you for checking in');
  }

  async function completeSession(type: WellnessSession['type'], name: string, minutes: number) {
    if (!user || savingSession) return;
    setSavingSession(true);
    try {
      const saved = await logWellnessSession(user.id, { type, name, duration_minutes: minutes });
      setSessions((current) => [saved, ...current.filter((session) => session.id !== saved.id)]);
      setBreathingExercise(null);
      setMeditation(null);
      setStretch(null);
      setBedtime(null);
      setCompletedSession({ type, name, minutes });
    } catch (e) {
      console.error('wellness session save error', e);
      toast('Your session could not be saved. Please try again.', 'error');
    } finally {
      setSavingSession(false);
    }
  }

  if (loading) return <div className="px-5 py-6 space-y-4"><div className="skeleton h-96 rounded-3xl" /></div>;
  if (loadError) {
    return (
      <div className="px-5 pt-6 pb-28 max-w-2xl mx-auto">
        <div className="flex items-center gap-3 mb-5">
          <button onClick={back} aria-label="Back" className="tap-target rounded-full p-2 hover:bg-[rgb(var(--bg-soft))] transition"><ArrowLeft size={22} /></button>
          <h1 className="font-display text-2xl font-semibold tracking-tight">Mood &amp; Stress</h1>
        </div>
        <ErrorState onRetry={() => void load()} message="We couldn't load your mood and wellness data. Check your connection and try again." />
      </div>
    );
  }

  return (
    <div className="px-5 pt-6 pb-28 max-w-2xl mx-auto">
      <div className="flex items-center gap-3 mb-5">
        <button onClick={back} aria-label="Back" className="tap-target rounded-full p-2 hover:bg-[rgb(var(--bg-soft))] transition"><ArrowLeft size={22} /></button>
        <h1 className="font-display text-2xl font-semibold tracking-tight">Mood & Stress</h1>
      </div>

      <div className="flex p-1 surface-2 rounded-2xl border border-soft gap-1 mb-5">
        {(['checkin', 'trends', 'calm'] as const).map((t) => (
          <button key={t} onClick={() => setActiveTab(t)} aria-pressed={activeTab === t}
            className={cn('flex-1 tap-target rounded-xl px-3 py-2 text-sm font-semibold transition-all',
              activeTab === t ? 'gradient-bloom text-white shadow-soft' : 'text-soft')}>
            {t === 'checkin' ? 'Check-in' : t === 'trends' ? 'Trends' : 'Calm'}
          </button>
        ))}
      </div>

      {activeTab === 'checkin' && (
        <div className="space-y-4 animate-fade-up">
          <Card>
            <p className="font-semibold text-sm mb-1">How are you feeling?</p>
            <p className="text-xs text-soft mb-4">Tap one — takes less than 10 seconds.</p>
            <div className="grid grid-cols-4 gap-2.5">
              {MOODS.map((m) => (
                <button key={m.id} onClick={() => selectMood(m)} aria-pressed={mood === m.id} disabled={savingMood}
                  className={cn('flex flex-col items-center gap-1.5 py-3 rounded-2xl border-2 transition-all btn-press',
                    mood === m.id ? 'border-transparent shadow-soft' : 'border-soft')}
                  style={mood === m.id ? { background: `${m.color}22` } : {}}>
                  <span className="text-2xl">{m.emoji}</span>
                  <span className="text-[10px] font-semibold">{m.label}</span>
                </button>
              ))}
            </div>
          </Card>
          {mood && <Card className="bg-gradient-to-br from-[rgb(var(--surface))] to-[rgb(var(--surface-2))]"><p className="text-sm">{acknowledge(mood)}</p></Card>}
          <Card>
            <label className="block">
              <span className="text-sm font-semibold">A note for today <span className="text-faint font-normal">(optional)</span></span>
              <textarea className="input mt-1.5 min-h-[90px] resize-none" placeholder="One sentence about how you feel..." value={note || existingNote} onChange={(e) => setNote(e.target.value)} />
            </label>
            <Button fullWidth className="mt-3" onClick={() => void save({ mood_note: note || existingNote }, 'Note saved')} disabled={savingMood}><Check size={18} /> {savingMood ? 'Saving…' : 'Save note'}</Button>
            <p className="text-xs text-soft text-center mt-3">All feelings are welcome here. Naming them is part of caring for yourself.</p>
          </Card>
        </div>
      )}

      {activeTab === 'trends' && (
        <div className="space-y-4 animate-fade-up">
          {/* Weekly Mood Timeline */}
          <Card>
            <div className="flex items-center gap-2 mb-4">
              <TrendingUp size={18} style={{ color: '#ff619c' }} />
              <p className="font-semibold text-sm">Weekly mood timeline</p>
            </div>
            {weekMoods.length === 0 ? (
              <p className="text-sm text-soft text-center py-6">Check in for a few days to see your mood pattern.</p>
            ) : (
              <div className="space-y-2">
                {recent.slice(0, 7).reverse().map((l, i) => {
                  const m = MOODS.find((mo) => mo.id === l.mood);
                  return (
                    <div key={l.id || i} className="flex items-center gap-3">
                      <span className="text-[10px] text-faint w-8">{dayLabel(l.log_date).slice(0, 3)}</span>
                      <div className="flex-1 h-7 rounded-full bg-[rgb(var(--surface-2))] overflow-hidden">
                        {m && <div className="h-full rounded-full flex items-center px-3 gap-2" style={{ background: `${m.color}22`, width: '100%' }}>
                          <span className="text-sm">{m.emoji}</span>
                          <span className="text-xs font-semibold" style={{ color: m.color }}>{m.label}</span>
                        </div>}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>

          {/* Mood Distribution */}
          {monthMoods.length > 0 && (
            <Card>
              <div className="flex items-center gap-2 mb-3">
                <Sparkles size={16} style={{ color: 'rgb(var(--accent))' }} />
                <p className="font-semibold text-sm">Mood distribution this month</p>
              </div>
              <div className="space-y-2.5">
                {Object.entries(monthCounts).sort((a, b) => b[1] - a[1]).map(([id, count]) => {
                  const m = MOODS.find((mo) => mo.id === id);
                  if (!m) return null;
                  const pctVal = Math.round((count / monthMoods.length) * 100);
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
            </Card>
          )}

          {/* Average Mood */}
          {monthMoods.length > 0 && (
            <Card className="flex items-center gap-4">
              <div className="grid place-items-center h-14 w-14 rounded-2xl" style={{ background: 'rgb(255 97 156 / 0.15)' }}>
                <span className="text-2xl">{averageMoodEmoji(monthMoods)}</span>
              </div>
              <div>
                <p className="text-xs text-faint font-semibold uppercase tracking-wide">Average mood this month</p>
                <p className="font-display text-lg font-semibold mt-0.5">{averageMoodLabel(monthMoods)}</p>
                <p className="text-xs text-soft">{monthMoods.length} check-ins</p>
              </div>
            </Card>
          )}

          {/* Mood vs Sleep */}
          {recent.filter((l) => l.mood && l.sleep_hours != null).length >= 3 && (
            <Card>
              <div className="flex items-center gap-2 mb-3">
                <Moon size={16} style={{ color: '#603fbd' }} />
                <p className="font-semibold text-sm">Mood vs Sleep</p>
              </div>
              <p className="text-sm text-soft">{moodVsSleepInsight(recent)}</p>
            </Card>
          )}

          {/* Mood vs Movement */}
          {recent.filter((l) => l.mood && (l.activity_minutes ?? 0) > 0).length >= 3 && (
            <Card>
              <div className="flex items-center gap-2 mb-3">
                <Activity size={16} style={{ color: '#ff7335' }} />
                <p className="font-semibold text-sm">Mood vs Movement</p>
              </div>
              <p className="text-sm text-soft">{moodVsMovementInsight(recent)}</p>
            </Card>
          )}

          {/* Emotional Pattern + AI Insight */}
          {monthMoods.length >= 3 && (
            <Card className="bg-gradient-to-br from-[rgb(var(--surface))] to-[rgb(var(--surface-2))]">
              <div className="flex items-center gap-2 mb-2">
                <Sparkles size={16} style={{ color: 'rgb(var(--accent))' }} />
                <p className="font-semibold text-sm">AI Insight</p>
              </div>
              <p className="text-sm text-soft">{moodAiInsight(recent, monthMoods)}</p>
            </Card>
          )}
        </div>
      )}

      {activeTab === 'calm' && (
        <div className="space-y-4 animate-fade-up">
          {/* Today's recommendation */}
          <Card className="bg-gradient-to-br from-[rgb(var(--surface))] to-[rgb(var(--surface-2))] relative overflow-hidden">
            <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full blur-2xl opacity-15" style={{ background: '#4fc397' }} />
            <button onClick={recommendation.action} className="relative flex items-center gap-3 w-full text-left btn-press">
              <span className="text-3xl shrink-0">{recommendation.emoji}</span>
              <div className="flex-1">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-faint">Today's recommendation</p>
                <p className="font-display text-sm font-medium leading-snug mt-0.5">{recommendation.text}</p>
                <p className="text-xs text-soft mt-1">Tap to begin</p>
              </div>
            </button>
          </Card>

          {/* Daily quote */}
          <Card className="bg-gradient-to-br from-[rgb(var(--surface))] to-[rgb(var(--surface-2))]">
            <div className="flex items-start gap-3">
              <Quote size={20} style={{ color: 'rgb(var(--accent))' }} className="shrink-0 mt-0.5" />
              <div>
                <p className="font-display text-base italic">{dailyQuote}</p>
                <p className="text-xs text-faint mt-2">Your daily reminder</p>
              </div>
            </div>
          </Card>

          {/* Breathing exercises — each launches unique experience */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Wind size={18} style={{ color: '#4fc397' }} />
              <h2 className="font-semibold text-sm">Breathing exercises</h2>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {BREATHING_EXERCISES.map((b) => (
                <Card key={b.id} className="p-4" interactive onClick={() => setBreathingExercise(b)}>
                  <span className="text-3xl">{b.emoji}</span>
                  <p className="font-semibold text-sm mt-2">{b.name}</p>
                  <p className="text-xs text-soft mt-1">{b.desc}</p>
                  <p className="text-[11px] text-faint mt-2">{b.pattern}</p>
                </Card>
              ))}
            </div>
          </div>

          {/* Meditation — each launches unique guided timer */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Brain size={18} style={{ color: '#a98dff' }} />
              <h2 className="font-semibold text-sm">Meditation</h2>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {MEDITATIONS.map((m) => (
                <Card key={m.id} className="p-4" interactive onClick={() => setMeditation(m)}>
                  <span className="text-3xl">{m.emoji}</span>
                  <p className="font-semibold text-sm mt-2">{m.name}</p>
                  <p className="text-xs text-soft mt-1">{m.desc}</p>
                  <p className="text-[11px] text-faint mt-2">{m.duration} · {m.steps.length} steps</p>
                </Card>
              ))}
            </div>
          </div>

          {/* Stretching — each launches step-by-step guide */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Activity size={18} style={{ color: '#ff7335' }} />
              <h2 className="font-semibold text-sm">Stretching routines</h2>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {STRETCH_ROUTINES.map((s) => (
                <Card key={s.id} className="p-4" interactive onClick={() => setStretch(s)}>
                  <span className="text-3xl">{s.emoji}</span>
                  <p className="font-semibold text-sm mt-2">{s.name}</p>
                  <p className="text-xs text-soft mt-1">{s.desc}</p>
                  <p className="text-[11px] text-faint mt-2">{s.duration} · {s.steps.length} steps</p>
                </Card>
              ))}
            </div>
          </div>

          {/* Bedtime routines */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Moon size={18} style={{ color: '#603fbd' }} />
              <h2 className="font-semibold text-sm">Bedtime routines</h2>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {BEDTIME_ROUTINES.map((b) => (
                <Card key={b.id} className="p-4" interactive onClick={() => setBedtime(b)}>
                  <span className="text-3xl">{b.emoji}</span>
                  <p className="font-semibold text-sm mt-2">{b.name}</p>
                  <p className="text-xs text-soft mt-1">{b.desc}</p>
                  <p className="text-[11px] text-faint mt-2">{b.duration} · {b.steps.length} steps</p>
                </Card>
              ))}
            </div>
          </div>

          {/* Grounding exercises */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Anchor size={18} style={{ color: '#603fbd' }} />
              <h2 className="font-semibold text-sm">Grounding exercises</h2>
            </div>
            <div className="space-y-2.5">
              {GROUNDING_EXERCISES.map((g) => (
                <Card key={g.id} className="p-4 flex items-center gap-3">
                  <span className="text-2xl">{g.emoji}</span>
                  <div>
                    <p className="font-semibold text-sm">{g.name}</p>
                    <p className="text-xs text-soft mt-0.5">{g.desc}</p>
                  </div>
                </Card>
              ))}
            </div>
          </div>

          {/* Wellness history */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Heart size={16} style={{ color: 'rgb(var(--accent))' }} />
              <h2 className="font-semibold text-sm">Your wellness history</h2>
            </div>
            <Card className="p-4">
              <div className="grid grid-cols-4 gap-3 text-center mb-4">
                <HistStat label="Today" value={`${todaySessions}`} />
                <HistStat label="This week" value={`${weekSessions}`} />
                <HistStat label="This month" value={`${monthSessions}`} />
                <HistStat label="Total min" value={`${totalMinutes}`} />
              </div>
              {favType && <p className="text-xs text-soft text-center">Favourite: {favType}</p>}
              {sessions.length > 0 && (
                <div className="space-y-2 mt-4 pt-3 border-t border-soft">
                  {sessions.slice(0, 5).map((s) => (
                    <div key={s.id} className="flex items-center justify-between text-xs">
                      <span className="flex items-center gap-2">
                        <span className="text-base">{s.type === 'breathing' ? '🫁' : s.type === 'meditation' ? '🧘‍♀️' : s.type === 'stretching' ? '🤸‍♀️' : '🌙'}</span>
                        <span className="font-medium">{s.name}</span>
                      </span>
                      <span className="text-faint">{s.duration_minutes}m · {formatRelative(s.completed_at)}</span>
                    </div>
                  ))}
                </div>
              )}
              {sessions.length === 0 && <p className="text-xs text-soft text-center py-2">Complete your first session to see it here.</p>}
            </Card>
          </div>

          <p className="text-xs text-faint text-center px-4">Bloom never dismisses your emotions. Every feeling is valid and acknowledged.</p>
        </div>
      )}

      {/* Functional experience sheets */}
      {breathingExercise && <BreathingExperience exercise={breathingExercise} onClose={() => setBreathingExercise(null)} onComplete={(min) => completeSession('breathing', breathingExercise.name, min)} />}
      {meditation && <MeditationExperience meditation={meditation} onClose={() => setMeditation(null)} onComplete={(min) => completeSession('meditation', meditation.name, min)} />}
      {stretch && <StretchExperience stretch={stretch} onClose={() => setStretch(null)} onComplete={(min) => completeSession('stretching', stretch.name, min)} />}
      {bedtime && <BedtimeExperience routine={bedtime} onClose={() => setBedtime(null)} onComplete={(min) => completeSession('bedtime', bedtime.name, min)} />}
      {completedSession && <CompletionScreen session={completedSession} onClose={() => setCompletedSession(null)} onMoodCheck={() => { setCompletedSession(null); setActiveTab('checkin'); }} />}
    </div>
  );
}

function acknowledge(mood: string): string {
  const map: Record<string, string> = {
    happy: 'Wonderful — hold onto that warmth. What brought you joy today?',
    calm: 'Peace is precious. Enjoy this gentle moment.',
    motivated: 'That energy is beautiful. Channel it into something kind for yourself.',
    neutral: 'Neutral is perfectly okay. Not every day needs to be extraordinary.',
    sad: 'Sadness is welcome here. You do not have to fix it — just let it be.',
    anxious: 'Anxiety is your mind trying to protect you. Take one slow breath — you are safe in this moment.',
    angry: 'Anger is valid. It tells you something matters. Let it move through you without judgment.',
    stressed: 'Stress is heavy, and you are carrying it. One thing at a time — you do not have to solve everything now.',
  };
  return map[mood] ?? 'Thank you for sharing how you feel.';
}

// ============ Breathing Experience (unique per-exercise phases, animated circle) ============
function BreathingExperience({ exercise, onClose, onComplete }: { exercise: BreathingExercise; onClose: () => void; onComplete: (min: number) => void }) {
  const [phase, setPhase] = useState<'intro' | 'countdown' | 'running' | 'paused' | 'done'>('intro');
  const [duration, setDuration] = useState(3);
  const [elapsed, setElapsed] = useState(0);
  const [phaseIdx, setPhaseIdx] = useState(0);
  const [phaseElapsed, setPhaseElapsed] = useState(0);
  const [countdown, setCountdown] = useState(3);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const phases = exercise.phases;
  const totalCycle = phases.reduce((a, p) => a + p.seconds, 0);
  const targetSeconds = duration * 60;
  const currentPhase = phases[phaseIdx] ?? phases[0];

  // Countdown effect: 3 → 2 → 1 → running
  useEffect(() => {
    if (phase !== 'countdown') return;
    timerRef.current = setInterval(() => {
      setCountdown((c) => {
        if (c <= 1) {
          setPhase('running');
          if (timerRef.current) clearInterval(timerRef.current);
          return 0;
        }
        return c - 1;
      });
    }, 1000);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [phase]);

  // Running effect: tick each second, track phase position within cycle
  useEffect(() => {
    if (phase !== 'running') return;
    timerRef.current = setInterval(() => {
      setElapsed((e) => {
        const next = e + 1;
        if (next >= targetSeconds) {
          setPhase('done');
          if (timerRef.current) clearInterval(timerRef.current);
          return targetSeconds;
        }
        // Calculate which phase we're in
        const cyclePos = next % totalCycle;
        let acc = 0;
        let newIdx = 0;
        for (let i = 0; i < phases.length; i++) {
          acc += phases[i].seconds;
          if (cyclePos < acc) { newIdx = i; setPhaseElapsed(cyclePos - (acc - phases[i].seconds)); break; }
        }
        setPhaseIdx(newIdx);
        return next;
      });
    }, 1000);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [phase, targetSeconds, totalCycle, phases]);

  function start() { setCountdown(3); setPhase('countdown'); setElapsed(0); setPhaseIdx(0); setPhaseElapsed(0); }
  function pause() { setPhase('paused'); if (timerRef.current) clearInterval(timerRef.current); }
  function resume() { setPhase('running'); }
  function finish() { onComplete(Math.max(1, Math.round(elapsed / 60))); }

  const progress = Math.min(100, (elapsed / targetSeconds) * 100);

  return (
    <Sheet open onClose={onClose} title={exercise.name}>
      {phase === 'intro' && (
        <div className="space-y-5 py-4">
          <div className="text-center">
            <span className="text-5xl block mb-3">{exercise.emoji}</span>
            <p className="text-sm text-soft">{exercise.desc}</p>
          </div>
          <div className="rounded-2xl bg-[rgb(var(--surface-2))] p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-faint mb-2">How to do it</p>
            <p className="text-sm text-soft">{exercise.instructions}</p>
          </div>
          <div className="rounded-2xl bg-[rgb(var(--surface-2))] p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-faint mb-2">Benefits</p>
            <p className="text-sm text-soft">{exercise.benefits}</p>
          </div>
          <div>
            <p className="text-sm font-semibold mb-2">Choose duration</p>
            <div className="flex gap-2">
              {[1, 3, 5, 10].map((m) => (
                <button key={m} className="chip flex-1" aria-pressed={duration === m} onClick={() => setDuration(m)}>{m} min</button>
              ))}
            </div>
          </div>
          <p className="text-xs text-soft text-center">Pattern: {exercise.pattern}</p>
          <Button fullWidth onClick={start}><Play size={18} /> Begin</Button>
        </div>
      )}

      {phase === 'countdown' && (
        <div className="py-12 text-center">
          <p className="text-sm text-soft mb-4">Get ready...</p>
          <p className="font-display text-7xl font-bold animate-breathe" style={{ color: '#4fc397' }}>{countdown}</p>
        </div>
      )}

      {(phase === 'running' || phase === 'paused') && (
        <div className="py-6">
          <div className="grid place-items-center h-56 mb-6">
            <div className="rounded-full grid place-items-center"
              style={{
                width: 140, height: 140,
                background: 'linear-gradient(135deg, #4fc397, #2bab7c)',
                transform: `scale(${currentPhase.scale})`,
                transition: `transform ${currentPhase.seconds}s ease-in-out`,
                boxShadow: '0 0 40px rgba(79,195,151,0.3)',
              }}>
              <Wind size={48} className="text-white" />
            </div>
          </div>
          <p className="font-display text-2xl font-bold text-center" style={{ color: '#4fc397' }}>{currentPhase.label}</p>
          <p className="text-xs text-faint text-center mt-1">{phaseElapsed}s of {currentPhase.seconds}s</p>
          {/* Phase indicator dots */}
          <div className="flex justify-center gap-1.5 mt-3">
            {phases.map((p, i) => (
              <div key={i} className="h-1.5 rounded-full transition-all" style={{
                width: i === phaseIdx ? 20 : 6,
                background: i === phaseIdx ? '#4fc397' : 'rgb(var(--border) / 0.5)',
              }} />
            ))}
          </div>
          <div className="mt-6">
            <div className="flex justify-between text-xs text-faint mb-1">
              <span>{Math.floor(elapsed / 60)}:{String(elapsed % 60).padStart(2, '0')}</span>
              <span>{duration}:00</span>
            </div>
            <div className="h-2 rounded-full bg-[rgb(var(--border) / 0.5)] overflow-hidden">
              <div className="h-full rounded-full transition-all duration-1000" style={{ width: `${progress}%`, background: 'linear-gradient(90deg, #4fc397, #2bab7c)' }} />
            </div>
          </div>
          <div className="flex gap-3 mt-6">
            {phase === 'running' ? (
              <Button variant="ghost" fullWidth onClick={pause}><Pause size={18} /> Pause</Button>
            ) : (
              <Button variant="ghost" fullWidth onClick={resume}><Play size={18} /> Resume</Button>
            )}
            <Button fullWidth onClick={finish}>Finish</Button>
          </div>
        </div>
      )}

      {phase === 'done' && (
        <div className="py-6 text-center">
          <span className="text-5xl block mb-4">🌸</span>
          <p className="font-display text-xl font-semibold">Wonderful</p>
          <p className="text-sm text-soft mt-2">You completed {duration} minutes of {exercise.name}.</p>
          <Button fullWidth className="mt-6" onClick={finish}>Done</Button>
        </div>
      )}
    </Sheet>
  );
}

// ============ Meditation Experience (welcome, countdown, guided steps, timer) ============
function MeditationExperience({ meditation, onClose, onComplete }: { meditation: MeditationItem; onClose: () => void; onComplete: (min: number) => void }) {
  const [phase, setPhase] = useState<'intro' | 'countdown' | 'running' | 'paused' | 'done'>('intro');
  const [duration, setDuration] = useState(Number(meditation.duration.match(/\d+/)?.[0] ?? 5));
  const [elapsed, setElapsed] = useState(0);
  const [stepIdx, setStepIdx] = useState(0);
  const [countdown, setCountdown] = useState(3);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const targetSeconds = duration * 60;
  const stepInterval = Math.floor(targetSeconds / meditation.steps.length);

  // Countdown
  useEffect(() => {
    if (phase !== 'countdown') return;
    timerRef.current = setInterval(() => {
      setCountdown((c) => {
        if (c <= 1) { setPhase('running'); if (timerRef.current) clearInterval(timerRef.current); return 0; }
        return c - 1;
      });
    }, 1000);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [phase]);

  // Running
  useEffect(() => {
    if (phase !== 'running') return;
    timerRef.current = setInterval(() => {
      setElapsed((e) => {
        const next = e + 1;
        if (next >= targetSeconds) { setPhase('done'); if (timerRef.current) clearInterval(timerRef.current); return targetSeconds; }
        setStepIdx(Math.min(meditation.steps.length - 1, Math.floor(next / stepInterval)));
        return next;
      });
    }, 1000);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [phase, targetSeconds, stepInterval, meditation.steps.length]);

  function start() { setCountdown(3); setPhase('countdown'); setElapsed(0); setStepIdx(0); }
  function pause() { setPhase('paused'); if (timerRef.current) clearInterval(timerRef.current); }
  function resume() { setPhase('running'); }
  function finish() { onComplete(Math.max(1, Math.round(elapsed / 60))); }
  const progress = Math.min(100, (elapsed / targetSeconds) * 100);

  return (
    <Sheet open onClose={onClose} title={meditation.name}>
      {phase === 'intro' && (
        <div className="space-y-5 py-4">
          <div className="text-center">
            <span className="text-5xl block mb-3">{meditation.emoji}</span>
            <p className="text-sm text-soft">{meditation.desc}</p>
            <p className="text-xs text-faint mt-1">{meditation.duration} · {meditation.steps.length} guided steps</p>
          </div>
          <div className="rounded-2xl bg-[rgb(var(--surface-2))] p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-faint mb-2">How it works</p>
            <p className="text-sm text-soft">You will be guided through {meditation.steps.length} gentle steps with a countdown and soothing background. Find a quiet, comfortable space.</p>
          </div>
          <div>
            <p className="text-sm font-semibold mb-2">Choose duration</p>
            <div className="flex gap-2">
              {[3, 5, 8, 10].map((m) => (
                <button key={m} className="chip flex-1" aria-pressed={duration === m} onClick={() => setDuration(m)}>{m} min</button>
              ))}
            </div>
          </div>
          <Button fullWidth onClick={start}><Play size={18} /> Begin meditation</Button>
        </div>
      )}

      {phase === 'countdown' && (
        <div className="py-12 text-center">
          <p className="text-sm text-soft mb-4">Find a comfortable position...</p>
          <p className="font-display text-7xl font-bold animate-breathe" style={{ color: '#a98dff' }}>{countdown}</p>
        </div>
      )}

      {(phase === 'running' || phase === 'paused') && (
        <div className="py-6">
          <div className="grid place-items-center h-40 mb-4 rounded-3xl" style={{ background: 'linear-gradient(135deg, rgba(169,141,255,0.15), rgba(169,141,255,0.05))' }}>
            <span className="text-5xl animate-breathe">{meditation.emoji}</span>
          </div>
          <div className="text-center mb-4 min-h-[60px]">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-faint mb-1">Guided step {stepIdx + 1} of {meditation.steps.length}</p>
            <p className="text-sm font-medium leading-relaxed">{meditation.steps[stepIdx]}</p>
          </div>
          {/* Step indicator dots */}
          <div className="flex justify-center gap-1 mb-4">
            {meditation.steps.map((_, i) => (
              <div key={i} className="h-1.5 rounded-full transition-all" style={{
                width: i === stepIdx ? 20 : 6,
                background: i === stepIdx ? '#a98dff' : 'rgb(var(--border) / 0.5)',
              }} />
            ))}
          </div>
          <div className="mb-6">
            <div className="flex justify-between text-xs text-faint mb-1">
              <span>{Math.floor(elapsed / 60)}:{String(elapsed % 60).padStart(2, '0')}</span>
              <span>{duration}:00</span>
            </div>
            <div className="h-2 rounded-full bg-[rgb(var(--border) / 0.5)] overflow-hidden">
              <div className="h-full rounded-full transition-all duration-1000" style={{ width: `${progress}%`, background: 'linear-gradient(90deg, #a98dff, #603fbd)' }} />
            </div>
          </div>
          <div className="flex gap-3">
            {phase === 'running' ? <Button variant="ghost" fullWidth onClick={pause}><Pause size={18} /> Pause</Button> : <Button variant="ghost" fullWidth onClick={resume}><Play size={18} /> Resume</Button>}
            <Button fullWidth onClick={finish}>Finish</Button>
          </div>
        </div>
      )}

      {phase === 'done' && (
        <div className="py-6 text-center">
          <span className="text-5xl block mb-4">🌸</span>
          <p className="font-display text-xl font-semibold">Beautiful</p>
          <p className="text-sm text-soft mt-2">You completed {duration} minutes of {meditation.name}.</p>
          <Button fullWidth className="mt-6" onClick={finish}>Done</Button>
        </div>
      )}
    </Sheet>
  );
}

// ============ Stretch Experience (step-by-step with Start button, hold timer) ============
function StretchExperience({ stretch, onClose, onComplete }: { stretch: StretchRoutine; onClose: () => void; onComplete: (min: number) => void }) {
  const [stepIdx, setStepIdx] = useState(0);
  const [phase, setPhase] = useState<'intro' | 'running' | 'paused' | 'done'>('intro');
  const [stepTimer, setStepTimer] = useState(30);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (phase !== 'running') return;
    timerRef.current = setInterval(() => {
      setStepTimer((t) => {
        if (t <= 1) {
          if (stepIdx < stretch.steps.length - 1) {
            setStepIdx((i) => i + 1);
            return 30;
          } else {
            setPhase('done');
            if (timerRef.current) clearInterval(timerRef.current);
            return 0;
          }
        }
        return t - 1;
      });
    }, 1000);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [phase, stepIdx, stretch.steps.length]);

  function start() { setPhase('running'); setStepTimer(30); }
  function pause() { setPhase('paused'); if (timerRef.current) clearInterval(timerRef.current); }
  function resume() { setPhase('running'); }
  function next() {
    if (stepIdx < stretch.steps.length - 1) { setStepIdx((i) => i + 1); setStepTimer(30); }
    else setPhase('done');
  }
  function finish() { onComplete(Math.max(1, Math.round((stepIdx + 1) * 0.5))); }

  return (
    <Sheet open onClose={onClose} title={stretch.name}>
      {phase === 'intro' && (
        <div className="space-y-5 py-4">
          <div className="text-center">
            <span className="text-5xl block mb-3">{stretch.emoji}</span>
            <p className="text-sm text-soft">{stretch.desc}</p>
            <p className="text-xs text-faint mt-1">{stretch.duration} · {stretch.steps.length} steps</p>
          </div>
          <div className="rounded-2xl bg-[rgb(var(--surface-2))] p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-faint mb-2">What you'll do</p>
            <div className="space-y-1.5">
              {stretch.steps.map((s, i) => (
                <p key={i} className="text-sm text-soft flex gap-2"><span className="text-faint font-bold">{i + 1}.</span> {s}</p>
              ))}
            </div>
          </div>
          <Button fullWidth onClick={start}><Play size={18} /> Start Stretching</Button>
        </div>
      )}

      {(phase === 'running' || phase === 'paused') && (
        <div className="py-4">
          <div className="grid place-items-center h-32 mb-4 rounded-3xl" style={{ background: 'linear-gradient(135deg, rgba(255,115,53,0.15), rgba(255,115,53,0.05))' }}>
            <span className="text-5xl">{stretch.emoji}</span>
          </div>
          <div className="text-center mb-4">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-faint">Step {stepIdx + 1} of {stretch.steps.length}</p>
            <p className="text-sm font-medium leading-relaxed mt-1 min-h-[60px]">{stretch.steps[stepIdx]}</p>
          </div>
          <div className="text-center mb-4">
            <span className="font-display text-3xl font-bold" style={{ color: '#ff7335' }}>{stepTimer}s</span>
          </div>
          <div className="flex gap-3">
            {phase === 'running' ? <Button variant="ghost" fullWidth onClick={pause}><Pause size={18} /> Pause</Button> : <Button variant="ghost" fullWidth onClick={resume}><Play size={18} /> Resume</Button>}
            <Button variant="ghost" fullWidth onClick={next}>Next exercise</Button>
            <Button fullWidth onClick={finish}>Finish</Button>
          </div>
        </div>
      )}

      {phase === 'done' && (
        <div className="py-6 text-center">
          <span className="text-5xl block mb-4">🌸</span>
          <p className="font-display text-xl font-semibold">Well done</p>
          <p className="text-sm text-soft mt-2">You completed {stretch.name}.</p>
          <Button fullWidth className="mt-6" onClick={finish}>Done</Button>
        </div>
      )}
    </Sheet>
  );
}

// ============ Bedtime Experience (with Start button) ============
function BedtimeExperience({ routine, onClose, onComplete }: { routine: BedtimeRoutine; onClose: () => void; onComplete: (min: number) => void }) {
  const [stepIdx, setStepIdx] = useState(0);
  const [phase, setPhase] = useState<'intro' | 'running' | 'paused' | 'done'>('intro');
  const [stepTimer, setStepTimer] = useState(30);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (phase !== 'running') return;
    timerRef.current = setInterval(() => {
      setStepTimer((t) => {
        if (t <= 1) {
          if (stepIdx < routine.steps.length - 1) { setStepIdx((i) => i + 1); return 30; }
          else { setPhase('done'); if (timerRef.current) clearInterval(timerRef.current); return 0; }
        }
        return t - 1;
      });
    }, 1000);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [phase, stepIdx, routine.steps.length]);

  function start() { setPhase('running'); setStepTimer(30); }
  function pause() { setPhase('paused'); if (timerRef.current) clearInterval(timerRef.current); }
  function resume() { setPhase('running'); }
  function next() { if (stepIdx < routine.steps.length - 1) { setStepIdx((i) => i + 1); setStepTimer(30); } else setPhase('done'); }
  function finish() { onComplete(Math.max(1, Math.round((stepIdx + 1) * 0.5))); }

  return (
    <Sheet open onClose={onClose} title={routine.name}>
      {phase === 'intro' && (
        <div className="space-y-5 py-4">
          <div className="text-center">
            <span className="text-5xl block mb-3">{routine.emoji}</span>
            <p className="text-sm text-soft">{routine.desc}</p>
            <p className="text-xs text-faint mt-1">{routine.duration} · {routine.steps.length} steps</p>
          </div>
          <div className="rounded-2xl bg-[rgb(var(--surface-2))] p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-faint mb-2">Routine preview</p>
            <div className="space-y-1.5">
              {routine.steps.map((s, i) => (
                <p key={i} className="text-sm text-soft flex gap-2"><span className="text-faint font-bold">{i + 1}.</span> {s}</p>
              ))}
            </div>
          </div>
          <Button fullWidth onClick={start}><Play size={18} /> Start Session</Button>
        </div>
      )}

      {(phase === 'running' || phase === 'paused') && (
        <div className="py-4">
          <div className="grid place-items-center h-32 mb-4 rounded-3xl" style={{ background: 'linear-gradient(135deg, rgba(96,63,189,0.15), rgba(96,63,189,0.05))' }}>
            <span className="text-5xl">{routine.emoji}</span>
          </div>
          <div className="text-center mb-4">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-faint">Step {stepIdx + 1} of {routine.steps.length}</p>
            <p className="text-sm font-medium leading-relaxed mt-1 min-h-[60px]">{routine.steps[stepIdx]}</p>
          </div>
          <div className="text-center mb-4">
            <span className="font-display text-3xl font-bold" style={{ color: '#603fbd' }}>{stepTimer}s</span>
          </div>
          <div className="flex gap-3">
            {phase === 'running' ? <Button variant="ghost" fullWidth onClick={pause}><Pause size={18} /> Pause</Button> : <Button variant="ghost" fullWidth onClick={resume}><Play size={18} /> Resume</Button>}
            <Button variant="ghost" fullWidth onClick={next}>Next</Button>
            <Button fullWidth onClick={finish}>Finish</Button>
          </div>
        </div>
      )}

      {phase === 'done' && (
        <div className="py-6 text-center">
          <span className="text-5xl block mb-4">🌙</span>
          <p className="font-display text-xl font-semibold">Rest well</p>
          <p className="text-sm text-soft mt-2">Your bedtime routine is complete. Sweet dreams.</p>
          <Button fullWidth className="mt-6" onClick={finish}>Done</Button>
        </div>
      )}
    </Sheet>
  );
}

// ============ Completion Screen ============
function CompletionScreen({ session, onClose, onMoodCheck }: { session: { type: string; name: string; minutes: number }; onClose: () => void; onMoodCheck: () => void }) {
  return (
    <Sheet open onClose={onClose} title="">
      <div className="text-center py-8">
        <span className="text-6xl block mb-4 animate-bloom">🌸</span>
        <p className="font-display text-2xl font-semibold">Wonderful</p>
        <p className="text-sm text-soft mt-2">You just completed</p>
        <p className="font-semibold mt-1">{session.minutes} min of {session.name}</p>
        <p className="text-sm text-soft mt-4 max-w-xs mx-auto">Take a moment to notice how you feel.</p>
        <div className="space-y-2.5 mt-8">
          <Button fullWidth onClick={onMoodCheck}><Heart size={18} /> Log how you feel</Button>
          <Button variant="ghost" fullWidth onClick={onClose}>Return to Calm</Button>
        </div>
      </div>
    </Sheet>
  );
}

function HistStat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="font-display text-lg font-bold">{value}</p>
      <p className="text-[10px] text-soft mt-0.5">{label}</p>
    </div>
  );
}

const MOOD_SCORE: Record<string, number> = { happy: 5, motivated: 4.5, calm: 4, neutral: 3, sad: 2, anxious: 1.5, stressed: 1, angry: 0.5 };

function averageMoodEmoji(moods: string[]): string {
  const avg = moods.reduce((a, m) => a + (MOOD_SCORE[m] ?? 3), 0) / moods.length;
  if (avg >= 4.5) return '😊'; if (avg >= 3.5) return '😌'; if (avg >= 2.5) return '😐'; if (avg >= 1.5) return '😔'; return '😣';
}
function averageMoodLabel(moods: string[]): string {
  const avg = moods.reduce((a, m) => a + (MOOD_SCORE[m] ?? 3), 0) / moods.length;
  if (avg >= 4.5) return 'Mostly happy'; if (avg >= 3.5) return 'Mostly calm'; if (avg >= 2.5) return 'Balanced'; if (avg >= 1.5) return 'Low energy'; return 'Stressed';
}

function moodVsSleepInsight(logs: DailyLog[]): string {
  const withSleep = logs.filter((l) => l.mood && l.sleep_hours != null && (l.sleep_hours ?? 0) > 0);
  if (withSleep.length < 3) return 'Keep logging sleep and mood together to see how they connect.';
  const goodSleep = withSleep.filter((l) => (l.sleep_hours ?? 0) >= 7);
  const poorSleep = withSleep.filter((l) => (l.sleep_hours ?? 0) < 7);
  const goodAvg = goodSleep.length ? goodSleep.reduce((a, l) => a + (MOOD_SCORE[l.mood!] ?? 3), 0) / goodSleep.length : 0;
  const poorAvg = poorSleep.length ? poorSleep.reduce((a, l) => a + (MOOD_SCORE[l.mood!] ?? 3), 0) / poorSleep.length : 0;
  if (goodAvg > poorAvg + 0.5) return `Your mood tends to be better on days after 7+ hours of sleep. Sleep is your emotional foundation.`;
  return `No strong sleep-mood pattern yet — keep tracking to discover your unique connection.`;
}

function moodVsMovementInsight(logs: DailyLog[]): string {
  const withMove = logs.filter((l) => l.mood && (l.activity_minutes ?? 0) > 0);
  const noMove = logs.filter((l) => l.mood && (l.activity_minutes ?? 0) === 0);
  if (withMove.length < 3) return 'Log movement alongside mood to see how activity affects your feelings.';
  const moveAvg = withMove.reduce((a, l) => a + (MOOD_SCORE[l.mood!] ?? 3), 0) / withMove.length;
  const noMoveAvg = noMove.length ? noMove.reduce((a, l) => a + (MOOD_SCORE[l.mood!] ?? 3), 0) / noMove.length : 0;
  if (moveAvg > noMoveAvg + 0.5) return `Your mood tends to improve on days when you move your body. Even a short walk makes a difference.`;
  return `Movement and mood seem independent for you — both are valuable in their own way.`;
}

function moodAiInsight(logs: DailyLog[], monthMoods: string[]): string {
  const avg = monthMoods.reduce((a, m) => a + (MOOD_SCORE[m] ?? 3), 0) / monthMoods.length;
  const recentAvg = logs.slice(0, 7).filter((l) => l.mood).reduce((a, l) => a + (MOOD_SCORE[l.mood!] ?? 3), 0) / Math.max(1, logs.filter((l) => l.mood).length);
  if (recentAvg > avg + 0.5) return `Your mood has been improving recently compared to your monthly average. Something is working — keep it up.`;
  if (recentAvg < avg - 0.5) return `This week has been a bit harder than usual. That is okay — gentle days matter too.`;
  return `Your mood has been steady and consistent. Stability is its own kind of strength.`;
}
