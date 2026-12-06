import { useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useNav } from '@/context/NavContext';
import { fetchWeightHistory } from '@/lib/api';
import type { WeightEntry } from '@/lib/types';
import { Card } from '@/components/ui/Card';
import { Scale, TrendingDown, TrendingUp, Minus, Target, ArrowRight } from 'lucide-react';
import { calorieTargetFor, daysBetween, todayISO } from '@/lib/utils';

export function WeightCard() {
  const { user, profile } = useAuth();
  const { navigate } = useNav();
  const [history, setHistory] = useState<WeightEntry[]>([]);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    if (!user) return;
    (async () => {
      try {
        setLoadError(false);
        const h = await fetchWeightHistory(user.id);
        setHistory(h);
      } catch (e) {
        console.error('weight card load error', e);
        setLoadError(true);
      }
    })();
  }, [user]);

  const currentWeight = history[0]?.weight_kg ?? profile?.weight_kg ?? null;
  const goalWeight = profile?.goal_weight_kg ?? null;

  const weeklyChange = (() => {
    if (history.length < 2) return null;
    const today = history[0];
    const weekAgo = history.find((h) => daysBetween(h.log_date, today.log_date) >= 7);
    if (weekAgo) return +(today.weight_kg - weekAgo.weight_kg).toFixed(1);
    return null;
  })();

  const trend = weeklyChange === null ? null : weeklyChange < 0 ? 'down' : weeklyChange > 0 ? 'up' : 'flat';
  const calorieTarget = calorieTargetFor(currentWeight);

  const needsCheckIn = history.length > 0 && daysBetween(history[0].log_date, todayISO()) >= 7;

  return (
    <Card interactive onClick={() => navigate('/weight')} className="relative overflow-hidden">
      <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full blur-2xl opacity-15" style={{ background: '#ff8c69' }} />
      <div className="relative flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="grid place-items-center h-12 w-12 rounded-2xl" style={{ background: 'rgb(255 140 105 / 0.15)' }}>
            <Scale size={22} style={{ color: '#ff8c69' }} />
          </div>
          <div>
            <p className="font-semibold text-sm">Weight</p>
            <p className="font-display text-2xl font-bold">{currentWeight ? `${currentWeight}kg` : 'Set weight'}</p>
          </div>
        </div>
        <ArrowRight size={18} className="text-faint" />
      </div>

      <div className="relative mt-3 flex items-center gap-4 text-xs">
        {loadError && <span className="text-[rgb(var(--warning))]">Couldn't refresh weight history</span>}
        {goalWeight && (
          <span className="flex items-center gap-1 text-soft">
            <Target size={12} style={{ color: 'rgb(var(--accent))' }} />
            Goal {goalWeight}kg
          </span>
        )}
        {trend && (
          <span className="flex items-center gap-1 font-semibold" style={{ color: trend === 'down' ? 'rgb(var(--success))' : trend === 'up' ? 'rgb(var(--warning))' : 'rgb(var(--text-faint))' }}>
            {trend === 'down' ? <TrendingDown size={12} /> : trend === 'up' ? <TrendingUp size={12} /> : <Minus size={12} />}
            {weeklyChange !== null ? `${Math.abs(weeklyChange)}kg/wk` : ''}
          </span>
        )}
        {calorieTarget > 0 && (
          <span className="text-faint">{calorieTarget} kcal target</span>
        )}
      </div>

      {needsCheckIn && (
        <div className="relative mt-2 text-xs font-semibold" style={{ color: 'rgb(var(--accent))' }}>
          Weekly check-in due — tap to log
        </div>
      )}
    </Card>
  );
}
