import { Card } from '@/components/ui/Card';
import { Sparkles, Check, ArrowRight } from 'lucide-react';
import type { Challenge } from '@/lib/constants';
import { useNav } from '@/context/NavContext';

interface Props {
  challenge: Challenge;
  completed: boolean;
  onToggle: () => void;
}

export function ChallengeCard({ challenge, completed, onToggle }: Props) {
  const { navigate } = useNav();
  const Icon = challenge.icon;
  return (
    <Card className={completed ? 'ring-2 ring-[rgb(var(--success))]' : ''}>
      <div className="flex items-start gap-3">
        <div className="grid place-items-center h-11 w-11 rounded-2xl shrink-0 gradient-bloom text-white shadow-soft">
          <Icon size={20} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 mb-0.5">
            <Sparkles size={13} style={{ color: 'rgb(var(--accent))' }} />
            <span className="text-xs font-semibold uppercase tracking-wide text-faint">Today’s challenge</span>
          </div>
          <h3 className="font-display text-base font-semibold">{challenge.title}</h3>
          <p className="text-sm text-soft mt-0.5">{challenge.desc}</p>

          <div className="flex items-center gap-2 mt-3">
            <button
              onClick={onToggle}
              aria-pressed={completed}
              className={
                'tap-target inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition-all ' +
                (completed ? 'bg-[rgb(var(--success) / 0.15)] text-[rgb(var(--success))]' : 'btn-primary !py-2 !px-3.5 !text-sm')
              }
            >
              {completed ? <><Check size={16} /> Done — lovely</> : <>Mark as done</>}
            </button>
            <button onClick={() => navigate('/learn')} className="text-xs text-soft hover:text-[rgb(var(--text))] inline-flex items-center gap-1">
              Why this helps <ArrowRight size={12} />
            </button>
          </div>
        </div>
      </div>
    </Card>
  );
}
