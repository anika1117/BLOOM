import { useEffect, useState, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useNav } from '@/context/NavContext';
import { fetchAchievements } from '@/lib/api';
import { ACHIEVEMENTS } from '@/lib/constants';
import type { Achievement } from '@/lib/types';
import { Card } from '@/components/ui/Card';
import { ErrorState } from '@/components/ui/Feedback';
import { ArrowLeft, Lock } from 'lucide-react';
import { cn } from '@/lib/cn';

const tierColor: Record<string, string> = {
  bronze: '#c08457', silver: '#9aa6bd', gold: '#d4a13a', bloom: '#ff619c',
};
const tierLabel: Record<string, string> = {
  bronze: 'Bronze', silver: 'Silver', gold: 'Gold', bloom: 'Bloom',
};

export function AchievementsScreen() {
  const { user } = useAuth();
  const { back } = useNav();
  const [unlocked, setUnlocked] = useState<Achievement[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setLoadError(false);
    try {
      setUnlocked(await fetchAchievements(user.id));
    } catch (e) {
      console.error('achievements load error', e);
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    load();
  }, [load]);

  const unlockedIds = new Set(unlocked.map((a) => a.achievement_id));
  const unlockedCount = unlockedIds.size;
  const totalCount = ACHIEVEMENTS.length;

  return (
    <div className="px-5 pt-6 pb-28 max-w-2xl mx-auto">
      <div className="flex items-center gap-3 mb-5">
        <button onClick={back} aria-label="Back" className="tap-target rounded-full p-2 hover:bg-[rgb(var(--bg-soft))] transition"><ArrowLeft size={22} /></button>
        <h1 className="font-display text-2xl font-semibold tracking-tight">Achievements</h1>
      </div>

      {loadError ? (
        <ErrorState onRetry={load} />
      ) : (
        <>
          {/* Progress summary */}
          <Card className="mb-5 relative overflow-hidden">
            <div className="absolute -right-8 -top-8 h-32 w-32 rounded-full gradient-bloom opacity-15 blur-2xl" />
            <div className="flex items-center justify-between relative">
              <div>
                <p className="text-xs text-soft font-semibold uppercase tracking-wide">Your collection</p>
                <p className="font-display text-3xl font-bold mt-1">{unlockedCount}<span className="text-lg text-faint">/{totalCount}</span></p>
              </div>
              <div className="text-5xl">{unlockedCount >= totalCount ? '🌸' : unlockedCount >= totalCount / 2 ? '🌷' : '🌱'}</div>
            </div>
            <div className="h-2 rounded-full bg-[rgb(var(--border) / 0.5)] overflow-hidden mt-4">
              <div className="h-full gradient-bloom transition-all duration-700" style={{ width: `${(unlockedCount / totalCount) * 100}%` }} />
            </div>
            <p className="text-xs text-soft mt-2">
              {unlockedCount === 0 ? 'Log your first day to begin.' : unlockedCount >= totalCount ? 'You’ve bloomed every achievement!' : 'Keep showing up gently — they unlock on their own.'}
            </p>
          </Card>

          {loading ? (
            <div className="grid grid-cols-2 gap-3">{[0, 1, 2, 3].map((i) => <div key={i} className="skeleton h-36 rounded-3xl" />)}</div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              {ACHIEVEMENTS.map((a) => {
                const isUnlocked = unlockedIds.has(a.id);
                const color = tierColor[a.tier];
                return (
                  <Card key={a.id} className={cn('p-4 text-center transition-all', isUnlocked ? 'animate-bloom' : 'opacity-60')}>
                    <div className={cn('grid place-items-center h-14 w-14 rounded-2xl mx-auto mb-2', isUnlocked ? '' : 'border-2 border-dashed border-soft')} style={isUnlocked ? { background: `${color}22` } : {}}>
                      {isUnlocked ? <span className="text-2xl">{a.emoji}</span> : <Lock size={20} className="text-faint" />}
                    </div>
                    <p className="font-semibold text-sm text-balance">{a.title}</p>
                    <p className="text-xs text-soft mt-0.5">{a.desc}</p>
                    {isUnlocked && a.reward && (
                      <p className="text-[10px] text-faint mt-2 leading-relaxed">🎁 {a.reward}</p>
                    )}
                    <span className="inline-block mt-2 text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full" style={{ background: `${color}22`, color }}>{tierLabel[a.tier]}</span>
                  </Card>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
