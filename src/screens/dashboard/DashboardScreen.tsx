import { useMemo } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useDashboardData } from './useDashboardData';
import { CHALLENGES } from '@/lib/constants';
import { dailyPick, pct, totalActivityMinutes } from '@/lib/utils';
import { personalizedGreeting } from '@/lib/personalization';
import { useToast } from '@/components/ui/Toast';
import { Confetti } from '@/components/ui/Confetti';
import { useState } from 'react';
import { SkeletonCard, ErrorState } from '@/components/ui/Feedback';
import { DAILY_MOTIVATIONS } from '@/lib/moduleData';
import { Card } from '@/components/ui/Card';
import { Sparkles } from 'lucide-react';
import { TARGETS } from '@/lib/constants';

import { HealthScoreCard } from './HealthScoreCard';
import { HydrationCard } from './HydrationCard';
import { SummaryCards } from './SummaryCards';
import { ChallengeCard } from './ChallengeCard';
import { CycleCard } from './CycleCard';
import { MedicationCard } from './MedicationCard';
import { AchievementsCard } from './AchievementsCard';
import { WeeklyProgressCard } from './WeeklyProgressCard';
import { QuoteCard } from './QuoteAndInsight';
import { QuickActions } from './QuickActions';
import { WeightCard } from './WeightCard';

export function DashboardScreen() {
  const { profile } = useAuth();
  const data = useDashboardData();
  const { toast } = useToast();
  const [celebrate, setCelebrate] = useState(false);

  const challenge = useMemo(() => dailyPick(CHALLENGES, 'challenge'), []);
  const pg = useMemo(() => personalizedGreeting(profile, data.todayLog), [profile, data.todayLog]);
  const motivation = useMemo(() => dailyPick(DAILY_MOTIVATIONS, 'motivation'), []);

  if (data.loading && !data.todayLog) {
    return (
      <div className="px-5 py-6 space-y-4">
        <div className="skeleton h-16 rounded-3xl" />
        <SkeletonCard />
        <SkeletonCard />
        <div className="grid grid-cols-3 gap-3">{[0, 1, 2].map((i) => <SkeletonCard key={i} />)}</div>
        <SkeletonCard />
      </div>
    );
  }

  if (data.error && !data.todayLog && data.recentLogs.length === 0) { return <div className="px-5 py-6 max-w-2xl mx-auto"><ErrorState onRetry={data.refresh} /></div>; }
  const hydrationP = pct(data.todayLog?.hydration_glasses ?? 0, TARGETS.hydration_glasses);

  async function addGlass() {
    const next = (data.todayLog?.hydration_glasses ?? 0) + 1;
    const saved = await data.updateLog({ hydration_glasses: next, hydration_ml: next * 250 });
    if (!saved) return;
    if (next === TARGETS.hydration_glasses) { setCelebrate(true); toast('Hydration goal complete — well done', 'success'); setTimeout(() => setCelebrate(false), 2800); }
    else if (next === TARGETS.hydration_glasses - 1) toast('One more glass to go', 'info');
  }

  async function toggleChallenge() {
    const wasDone = !!data.challenge?.completed;
    const saved = await data.markChallenge(challenge.id, !wasDone);
    if (!saved) return;
    if (!wasDone) { setCelebrate(true); toast('Challenge complete — beautiful work', 'success'); setTimeout(() => setCelebrate(false), 2800); }
  }

  return (
    <div className="px-5 pt-6 pb-28 max-w-2xl mx-auto space-y-4">
      <Confetti show={celebrate} />

      {/* 1. Greeting */}
      <header className="animate-fade-up">
        <p className="text-sm text-soft">{pg.line1}</p>
        <h1 className="font-display text-3xl font-semibold tracking-tight">{pg.line2}</h1>
        <p className="text-sm text-soft mt-1">
          {hydrationP >= 100 ? 'You are blooming today.' : data.streak > 0 ? `Day ${data.streak} of your bloom — keep going gently.` : 'A new day to bloom, one small step at a time.'}
        </p>
      </header>

      {/* 2. Daily Motivation / Insight */}
      <div className="animate-fade-up" style={{ animationDelay: '0.03s' }}>
        <Card className="bg-gradient-to-br from-[rgb(var(--surface))] to-[rgb(var(--surface-2))] relative overflow-hidden">
          <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full blur-2xl opacity-15" style={{ background: 'rgb(var(--accent))' }} />
          <div className="relative flex items-center gap-3">
            <span className="text-3xl shrink-0">{motivation.emoji}</span>
            <div className="flex-1">
              <div className="flex items-center gap-1.5 mb-0.5">
                <Sparkles size={12} style={{ color: 'rgb(var(--accent))' }} />
                <span className="text-[10px] font-semibold uppercase tracking-wide text-faint">{motivation.type === 'motivation' ? 'Daily Motivation' : motivation.type === 'insight' ? 'Daily Insight' : motivation.type === 'affirmation' ? 'Affirmation' : 'PCOS Education'}</span>
              </div>
              <p className="font-display text-base font-medium leading-snug">{motivation.text}</p>
            </div>
          </div>
        </Card>
      </div>

      {/* 3. Today's Focus */}
      <div className="card p-4 flex items-center gap-3 animate-fade-up" style={{ animationDelay: '0.05s' }}>
        <div className="text-2xl">🎯</div>
        <div className="flex-1">
          <p className="text-xs text-faint font-semibold uppercase tracking-wide">Today's focus</p>
          <p className="font-semibold text-sm">{focusMessage(data)}</p>
        </div>
      </div>

      {/* 4. Quick Actions — moved high */}
      <div className="animate-fade-up" style={{ animationDelay: '0.08s' }}>
        <QuickActions />
      </div>

      {/* 5. Cycle */}
      <div className="animate-fade-up" style={{ animationDelay: '0.1s' }}>
        <CycleCard cycles={data.cycles} profile={profile} />
      </div>

      {/* 6. Today's Wellness (Bloom Score) — reduced prominence */}
      <div className="animate-fade-up" style={{ animationDelay: '0.12s' }}>
        <HealthScoreCard log={data.todayLog} streak={data.streak} />
      </div>

      {/* 7. Today's Challenge */}
      <div className="animate-fade-up" style={{ animationDelay: '0.14s' }}>
        <ChallengeCard challenge={challenge} completed={!!data.challenge?.completed} onToggle={toggleChallenge} />
      </div>

      {/* 8. Hydration + Sleep, Mood, Movement summary */}
      <div className="animate-fade-up" style={{ animationDelay: '0.16s' }}>
        <HydrationCard glasses={data.todayLog?.hydration_glasses ?? 0} onAdd={addGlass} />
      </div>

      <div className="animate-fade-up" style={{ animationDelay: '0.17s' }}>
        <WeightCard />
      </div>

      <div className="animate-fade-up" style={{ animationDelay: '0.18s' }}>
        <SummaryCards log={data.todayLog} />
      </div>

      {/* 9. Medication */}
      <div className="animate-fade-up" style={{ animationDelay: '0.2s' }}>
        <MedicationCard medications={data.medications} medChecks={data.medChecks} onToggle={data.toggleMed} />
      </div>

      {/* 10. Weekly Average Bloom Score */}
      <div className="animate-fade-up" style={{ animationDelay: '0.22s' }}>
        <WeeklyProgressCard logs={data.recentLogs} />
      </div>

      {/* 11. Achievements */}
      <div className="animate-fade-up" style={{ animationDelay: '0.24s' }}>
        <AchievementsCard achievements={data.achievements} />
      </div>

      {/* 12. Daily Quote + Insight */}
      <div className="animate-fade-up" style={{ animationDelay: '0.26s' }}>
        <QuoteCard />
      </div>
    </div>
  );
}

function focusMessage(data: ReturnType<typeof useDashboardData>): string {
  const log = data.todayLog;
  if (!log) return 'Log your first glass of water to start today bloom.';
  if ((log.hydration_glasses ?? 0) < TARGETS.hydration_glasses) return `One more glass — you are at ${log.hydration_glasses ?? 0} of ${TARGETS.hydration_glasses}.`;
  if (totalActivityMinutes(log) < 30) return 'A gentle walk would round out your day beautifully.';
  if (!log.mood) return 'Take a breath and check in with your mood.';
  if ((log.sleep_hours ?? 0) < 7) return 'Protect an earlier bedtime tonight.';
  return 'You have nourished your body today. Rest and enjoy it.';
}
