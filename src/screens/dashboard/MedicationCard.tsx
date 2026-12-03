import { Card } from '@/components/ui/Card';
import { Pill, Check, Plus } from 'lucide-react';
import type { Medication, MedicationCheck } from '@/lib/types';
import { todayISO } from '@/lib/utils';
import { useNav } from '@/context/NavContext';

interface Props {
  medications: Medication[];
  medChecks: MedicationCheck[];
  onToggle: (medId: string, taken: boolean) => void;
}

export function MedicationCard({ medications, medChecks, onToggle }: Props) {
  const { navigate } = useNav();
  const today = todayISO();
  const active = medications.filter((m) => m.active);
  const takenToday = active.filter((m) => medChecks.some((c) => c.medication_id === m.id && c.check_date === today && c.taken));

  return (
    <Card>
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="grid place-items-center h-9 w-9 rounded-xl" style={{ background: 'rgb(var(--primary) / 0.12)' }}>
            <Pill size={18} style={{ color: 'rgb(var(--primary))' }} />
          </div>
          <div>
            <p className="font-semibold text-sm">Medication</p>
            <p className="text-xs text-soft">{active.length === 0 ? 'No medications yet' : `${takenToday.length}/${active.length} taken today`}</p>
          </div>
        </div>
        <button onClick={() => navigate('/meds')} aria-label="Manage medications" className="tap-target grid place-items-center h-8 w-8 rounded-lg btn-ghost">
          <Plus size={16} />
        </button>
      </div>

      {active.length === 0 ? (
        <button onClick={() => navigate('/meds')} className="w-full text-left text-sm text-soft py-2">
          Add your supplements or prescriptions to get gentle reminders.
        </button>
      ) : (
        <div className="space-y-2">
          {active.slice(0, 4).map((m) => {
            const taken = medChecks.some((c) => c.medication_id === m.id && c.check_date === today && c.taken);
            return (
              <button
                key={m.id}
                onClick={() => onToggle(m.id, !taken)}
                className="w-full flex items-center gap-3 p-2.5 rounded-xl bg-[rgb(var(--surface-2))] hover:bg-[rgb(var(--bg-soft))] transition text-left"
              >
                <div className={'grid place-items-center h-7 w-7 rounded-full border-2 transition ' + (taken ? 'border-transparent gradient-bloom' : 'border-[rgb(var(--border))]')}>
                  {taken && <Check size={14} className="text-white" />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold truncate">{m.name}</p>
                  {m.dosage && <p className="text-xs text-soft">{m.dosage}</p>}
                </div>
                {m.time_of_day?.length > 0 && (
                  <span className="text-xs text-faint">{m.time_of_day[0]}</span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </Card>
  );
}
