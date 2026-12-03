import { Droplets, Plus } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { encouragement, pct } from '@/lib/utils';
import { TARGETS } from '@/lib/constants';
import { useNav } from '@/context/NavContext';

interface Props {
  glasses: number;
  onAdd: () => void;
}

export function HydrationCard({ glasses, onAdd }: Props) {
  const { navigate } = useNav();
  const target = TARGETS.hydration_glasses;
  const p = pct(glasses, target);
  const remaining = Math.max(0, target - glasses);

  return (
    <Card className="relative overflow-hidden" interactive onClick={() => navigate('/water')}>
      <div className="absolute -bottom-10 -right-6 h-32 w-32 rounded-full bg-mint-200/30 blur-2xl" style={{ background: 'rgb(79 195 151 / 0.18)' }} />
      <div className="flex items-center justify-between mb-3 relative">
        <div className="flex items-center gap-2">
          <div className="grid place-items-center h-9 w-9 rounded-xl" style={{ background: 'rgb(79 195 151 / 0.15)' }}>
            <Droplets size={18} style={{ color: 'rgb(79 195 151)' }} />
          </div>
          <div>
            <p className="font-semibold text-sm">Hydration</p>
            <p className="text-xs text-soft">{glasses} of {target} glasses</p>
          </div>
        </div>
        <button onClick={(e) => { e.stopPropagation(); onAdd(); }} aria-label="Add a glass" className="tap-target grid place-items-center h-9 w-9 rounded-xl gradient-bloom text-white shadow-soft hover:scale-105 active:scale-95 transition">
          <Plus size={18} />
        </button>
      </div>

      <div className="flex gap-1.5 relative">
        {Array.from({ length: target }).map((_, i) => (
          <div key={i} className="flex-1 h-14 rounded-xl border border-soft relative overflow-hidden bg-[rgb(var(--surface-2))]">
            <div
              className="absolute bottom-0 left-0 right-0 transition-all duration-700 ease-bloom rounded-b-xl"
              style={{
                height: i < glasses ? '100%' : '0%',
                background: 'linear-gradient(180deg, #82dab8, #2bab7c)',
              }}
            />
            {i < glasses && (
              <div className="absolute inset-0 grid place-items-center">
                <Droplets size={14} className="text-white/90" />
              </div>
            )}
          </div>
        ))}
      </div>
      <p className="text-xs text-soft mt-3 font-medium">{encouragement(p)}</p>
    </Card>
  );
}
