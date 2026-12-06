import { Card } from '@/components/ui/Card';
import { Moon, Smile, Activity } from 'lucide-react';
import { MOODS } from '@/lib/constants';
import type { DailyLog, Mood } from '@/lib/types';
import { useNav } from '@/context/NavContext';
import { totalActivityMinutes } from '@/lib/utils';

export function SummaryCards({ log }: { log: DailyLog | null }) {
  const { navigate } = useNav();
  const mood = MOODS.find((m) => m.id === (log?.mood as Mood | undefined));

  return (
    <div className="grid grid-cols-3 gap-3">
      <SummaryCard
        onClick={() => navigate('/sleep')}
        icon={<Moon size={16} />}
        tone="#603fbd"
        label="Sleep"
        value={log?.sleep_hours != null ? `${log.sleep_hours}h` : '—'}
        sub={log?.sleep_quality != null ? `${qualityWord(log.sleep_quality)}` : 'Log rest'}
      />
      <SummaryCard
        onClick={() => navigate('/mood')}
        icon={<Smile size={16} />}
        tone="#ff619c"
        label="Mood"
        value={mood ? mood.emoji : '—'}
        sub={mood ? mood.label : 'How are you?'}
      />
      <SummaryCard
        onClick={() => navigate('/activity')}
        icon={<Activity size={16} />}
        tone="#ff7335"
        label="Move"
        value={totalActivityMinutes(log) > 0 ? `${totalActivityMinutes(log)}m` : '—'}
        sub={log?.activity_type || (totalActivityMinutes(log) > 0 ? 'Logged today' : 'Take a walk')}
      />
    </div>
  );
}

function SummaryCard({ icon, tone, label, value, sub, onClick }: {
  icon: React.ReactNode; tone: string; label: string; value: string; sub: string; onClick: () => void;
}) {
  return (
    <Card interactive onClick={onClick} className="p-3.5">
      <div className="flex items-center gap-1.5 mb-2">
        <span style={{ color: tone }}>{icon}</span>
        <span className="text-xs text-soft font-medium">{label}</span>
      </div>
      <p className="font-display text-xl font-bold leading-none">{value}</p>
      <p className="text-[11px] text-faint mt-1.5 truncate">{sub}</p>
    </Card>
  );
}

function qualityWord(q: number): string {
  return ['Poor', 'Fair', 'Okay', 'Good', 'Great', 'Restful'][Math.max(0, Math.min(5, q - 1))] || 'Good';
}
