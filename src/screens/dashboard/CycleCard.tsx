import { Card } from '@/components/ui/Card';
import { HeartPulse, CalendarHeart, Droplets } from 'lucide-react';
import { daysUntilPeriod, phaseFor, cycleDayNumber, shortDate, avgCycleLength } from '@/lib/utils';
import type { PeriodCycle, Profile } from '@/lib/types';
import { useNav } from '@/context/NavContext';

export function CycleCard({ cycles, profile }: { cycles: PeriodCycle[]; profile: Profile | null }) {
  const { navigate } = useNav();
  const last = cycles[0];
  const computed = avgCycleLength(cycles.map((c) => ({ start_date: c.start_date })));
  const cycleLen = computed ?? profile?.cycle_length_days ?? 28;
  const cd = cycleDayNumber(last?.start_date ?? null, cycleLen);
  const du = daysUntilPeriod(last?.start_date ?? null, cycleLen);
  const phase = phaseFor(cd, cycleLen);

  const onPeriod = cd != null && cd <= Math.min(5, Math.round(cycleLen * 0.18));

  return (
    <Card interactive onClick={() => navigate('/cycle')} className="relative overflow-hidden">
      <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full blur-2xl opacity-20" style={{ background: phase.tone }} />
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="grid place-items-center h-9 w-9 rounded-xl" style={{ background: `${phase.tone}22` }}>
            <HeartPulse size={18} style={{ color: phase.tone }} />
          </div>
          <div>
            <p className="font-semibold text-sm">{onPeriod ? 'On your period' : 'Your cycle'}</p>
            <p className="text-xs text-soft">{phase.name} phase</p>
          </div>
        </div>
        <CalendarHeart size={18} className="text-faint" />
      </div>

      {cd !== null ? (
        <div>
          <div className="flex items-end justify-between mb-2">
            <div>
              <p className="text-xs text-soft">Cycle day</p>
              <p className="font-display text-2xl font-bold">{cd}</p>
            </div>
            <div className="text-right">
              {onPeriod ? (
                <p className="text-sm font-medium" style={{ color: phase.tone }}>Be extra gentle today</p>
              ) : du !== null ? (
                <>
                  <p className="text-xs text-soft">Next period in</p>
                  <p className="font-display text-2xl font-bold">{du}d</p>
                </>
              ) : null}
            </div>
          </div>
          <div className="h-2 rounded-full bg-[rgb(var(--border) / 0.5)] overflow-hidden">
            <div className="h-full rounded-full transition-all duration-700" style={{ width: `${Math.min(100, (cd / cycleLen) * 100)}%`, background: phase.tone }} />
          </div>
          {last && <p className="text-[11px] text-faint mt-2">Last started {shortDate(last.start_date)}</p>}
        </div>
      ) : (
        <div>
          <p className="text-sm text-soft">Log your last period to see predictions and phase guidance.</p>
          <button onClick={(e) => { e.stopPropagation(); navigate('/cycle'); }} className="btn-ghost mt-3 !py-2 !px-4 !text-sm inline-flex items-center gap-2">
            <Droplets size={14} /> Log a period
          </button>
        </div>
      )}
    </Card>
  );
}
