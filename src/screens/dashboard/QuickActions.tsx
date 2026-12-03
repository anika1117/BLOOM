import { Card } from '@/components/ui/Card';
import { MODULES } from '@/lib/constants';
import type { WellnessModule } from '@/lib/constants';
import { useNav } from '@/context/NavContext';

const QUICK: string[] = ['hydration', 'protein', 'fibre', 'activity', 'sleep', 'mood', 'weight', 'cycle'];

export function QuickActions() {
  const { navigate } = useNav();
  const items = QUICK.map((id) => MODULES.find((m) => m.id === id)).filter(Boolean) as WellnessModule[];

  const go = (id: string) => {
    if (id === 'hydration') navigate('/water');
    else if (id === 'activity') navigate('/activity');
    else if (id === 'cycle') navigate('/cycle');
    else if (id === 'sleep') navigate('/sleep');
    else if (id === 'mood') navigate('/mood');
    else if (id === 'weight') navigate('/weight');
    else if (id === 'protein' || id === 'fibre' || id === 'fat' || id === 'carbs' || id === 'fruit_veg') navigate(`/nutrition/${id}`);
    else navigate(`/log/${id}`);
  };

  return (
    <Card className="p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-faint mb-3">Quick actions</p>
      <div className="grid grid-cols-4 gap-2">
        {items.map((m) => (
          <button
            key={m.id}
            onClick={() => go(m.id)}
            className="flex flex-col items-center gap-2 p-2.5 rounded-2xl hover:bg-[rgb(var(--bg-soft))] active:scale-95 transition-all"
          >
            <div className="grid place-items-center h-11 w-11 rounded-2xl transition-transform hover:scale-105" style={{ background: `${m.color}22` }}>
              <m.icon size={20} style={{ color: m.color }} />
            </div>
            <span className="text-[11px] font-semibold text-center leading-tight">{m.label}</span>
          </button>
        ))}
      </div>
    </Card>
  );
}
