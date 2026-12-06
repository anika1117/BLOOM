import { useMemo } from 'react';
import { Flame } from 'lucide-react';
import { ProgressRing } from '@/components/ui/ProgressRing';
import { computeHealthScore, scoreLabel, totalActivityMinutes } from '@/lib/utils';
import { TARGETS } from '@/lib/constants';
import type { DailyLog } from '@/lib/types';

export function HealthScoreCard({ log, streak }: { log: DailyLog | null; streak: number }) {
  const score = useMemo(() => computeHealthScore(log), [log]);
  const { label, tone } = scoreLabel(score);

  return (
    <div className="card p-5 relative overflow-hidden">
      <div className="absolute -right-8 -top-8 h-32 w-32 rounded-full gradient-bloom opacity-10 blur-2xl" />
      <div className="flex items-start justify-between mb-3">
        <div>
          <p className="text-xs text-soft font-medium uppercase tracking-wide">Today’s bloom score</p>
          <p className="font-display text-lg font-semibold mt-0.5">{label}</p>
        </div>
        {streak > 0 && (
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full" style={{ background: 'rgb(var(--warning) / 0.12)' }}>
            <Flame size={15} style={{ color: 'rgb(var(--warning))' }} />
            <span className="text-sm font-bold" style={{ color: 'rgb(var(--warning))' }}>{streak}</span>
            <span className="text-xs" style={{ color: 'rgb(var(--warning))' }}>day{streak === 1 ? '' : 's'}</span>
          </div>
        )}
      </div>

      <div className="flex items-center gap-5">
        <ProgressRing progress={score} size={104} stroke={9} color={tone}>
          <span className="font-display text-2xl font-bold">{score}</span>
          <span className="text-[10px] text-faint uppercase tracking-wide">of 100</span>
        </ProgressRing>
        <div className="flex-1 space-y-2">
          <MiniMetric label="Hydration" value={log?.hydration_glasses ?? 0} target={TARGETS.hydration_glasses} color="#4fc397" />
          <MiniMetric label="Movement" value={totalActivityMinutes(log)} target={30} color="#ff7335" />
          <MiniMetric label="Sleep" value={log?.sleep_hours ?? 0} target={8} color="#603fbd" />
        </div>
      </div>
    </div>
  );
}

function MiniMetric({ label, value, target, color }: { label: string; value: number; target: number; color: string }) {
  const p = Math.min(100, Math.round((value / target) * 100));
  return (
    <div>
      <div className="flex justify-between text-xs mb-1">
        <span className="text-soft">{label}</span>
        <span className="font-semibold">{value}/{target}</span>
      </div>
      <div className="h-2 rounded-full bg-[rgb(var(--border) / 0.5)] overflow-hidden">
        <div className="h-full rounded-full transition-all duration-700 ease-bloom" style={{ width: `${p}%`, background: color }} />
      </div>
    </div>
  );
}
