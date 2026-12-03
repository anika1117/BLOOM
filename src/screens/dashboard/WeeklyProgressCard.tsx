import { Card } from '@/components/ui/Card';
import { TrendingUp } from 'lucide-react';
import type { DailyLog } from '@/lib/types';
import { dayLabel, isoDate, computeHealthScore, addDays } from '@/lib/utils';

export function WeeklyProgressCard({ logs }: { logs: DailyLog[] }) {
  // Build last 7 days
  const today = new Date();
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(today, -6 + i);
    const iso = isoDate(d);
    const log = logs.find((l) => l.log_date === iso);
    return { iso, label: dayLabel(iso), score: log ? computeHealthScore(log) : 0, has: !!log };
  });
  const maxScore = 100;
  const avg = logs.length ? Math.round(logs.reduce((a, l) => a + computeHealthScore(l), 0) / logs.length) : 0;

  return (
    <Card>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <TrendingUp size={18} style={{ color: 'rgb(var(--accent))' }} />
          <div>
            <p className="font-semibold text-sm">This week</p>
            <p className="text-xs text-soft">{avg > 0 ? `Avg bloom score ${avg}` : 'Start your streak'}</p>
          </div>
        </div>
      </div>

      <div className="flex items-end justify-between gap-2 h-24">
        {days.map((d, i) => {
          const h = d.has ? Math.max(6, (d.score / maxScore) * 100) : 4;
          const isToday = i === days.length - 1;
          return (
            <div key={d.iso} className="flex-1 flex flex-col items-center gap-1.5">
              <div className="w-full h-full flex items-end">
                <div
                  className={'w-full rounded-t-lg transition-all duration-700 ease-bloom ' + (isToday ? 'gradient-bloom' : '')}
                  style={{
                    height: `${h}%`,
                    background: d.has ? (isToday ? undefined : 'rgb(var(--accent) / 0.55)') : 'rgb(var(--border) / 0.4)',
                    animationDelay: `${i * 60}ms`,
                  }}
                />
              </div>
              <span className={'text-[10px] ' + (isToday ? 'font-bold text-[rgb(var(--primary))]' : 'text-faint')}>{d.label}</span>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
