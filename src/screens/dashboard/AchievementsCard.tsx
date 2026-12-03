import { Card } from '@/components/ui/Card';
import { Flower2 } from 'lucide-react';
import { ACHIEVEMENTS } from '@/lib/constants';
import type { Achievement } from '@/lib/types';
import { useNav } from '@/context/NavContext';

export function AchievementsCard({ achievements }: { achievements: Achievement[] }) {
  const { navigate } = useNav();
  const unlockedIds = new Set(achievements.map((a) => a.achievement_id));
  const recent = achievements
    .map((a) => ACHIEVEMENTS.find((x) => x.id === a.achievement_id))
    .filter((x): x is NonNullable<typeof x> => !!x)
    .slice(-3);
  const nextLocked = ACHIEVEMENTS.find((a) => !unlockedIds.has(a.id));

  const tierColor: Record<string, string> = {
    bronze: '#c08457', silver: '#9aa6bd', gold: '#d4a13a', bloom: '#ff619c',
  };

  return (
    <Card interactive onClick={() => navigate('/achievements')}>
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Flower2 size={18} style={{ color: 'rgb(var(--primary))' }} />
          <p className="font-semibold text-sm">Achievements</p>
        </div>
        <span className="text-xs text-soft font-medium">{achievements.length} unlocked</span>
      </div>

      {recent.length === 0 ? (
        <p className="text-sm text-soft">Log your first day to bloom your first achievement.</p>
      ) : (
        <div className="flex gap-2.5">
          {recent.map((def) => {
            return (
              <div key={def.id} className="flex-1 flex flex-col items-center text-center">
                <div className="grid place-items-center h-12 w-12 rounded-2xl mb-1.5" style={{ background: `${tierColor[def.tier]}22` }}>
                  <def.icon size={20} style={{ color: tierColor[def.tier] }} />
                </div>
                <p className="text-[11px] font-semibold leading-tight">{def.title}</p>
              </div>
            );
          })}
          {nextLocked && (
            <div className="flex-1 flex flex-col items-center text-center opacity-50">
              <div className="grid place-items-center h-12 w-12 rounded-2xl mb-1.5 border-2 border-dashed border-soft">
                <nextLocked.icon size={20} className="text-faint" />
              </div>
              <p className="text-[11px] text-faint leading-tight">{nextLocked.title}</p>
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
