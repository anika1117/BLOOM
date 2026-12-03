import { useNav } from '@/context/NavContext';
import { Home, BarChart3, Sparkles, BookOpen, User } from 'lucide-react';
import { cn } from '@/lib/cn';

const TABS = [
  { id: 'home', label: 'Home', icon: Home, path: '/home' },
  { id: 'reports', label: 'Reports', icon: BarChart3, path: '/reports' },
  { id: 'coach', label: 'Coach', icon: Sparkles, path: '/coach', highlight: true },
  { id: 'learn', label: 'Learn', icon: BookOpen, path: '/learn' },
  { id: 'profile', label: 'You', icon: User, path: '/settings' },
];

export function BottomNav() {
  const { route, navigate } = useNav();
  const active = TABS.find((t) => route.startsWith(t.path))?.id;

  return (
    <nav className="fixed bottom-0 inset-x-0 z-40 glass border-t border-soft safe-bottom" aria-label="Main navigation">
      <div className="max-w-2xl mx-auto flex items-stretch justify-around px-2 py-1.5">
        {TABS.map((t) => {
          const isActive = active === t.id;
          if (t.highlight) {
            return (
              <button
                key={t.id}
                onClick={() => navigate(t.path)}
                aria-label={t.label}
                aria-current={isActive ? 'page' : undefined}
                className="flex flex-col items-center justify-center -mt-6"
              >
                <div className={cn('grid place-items-center h-14 w-14 rounded-2xl shadow-glow transition-transform', isActive ? 'scale-105' : 'gradient-bloom text-white hover:scale-105')}>
                  <div className={cn('grid place-items-center h-14 w-14 rounded-2xl', isActive ? 'gradient-bloom text-white' : 'gradient-bloom text-white')}>
                    <t.icon size={24} className="text-white" />
                  </div>
                </div>
                <span className={cn('text-[10px] font-semibold mt-1', isActive ? 'text-[rgb(var(--primary))]' : 'text-faint')}>{t.label}</span>
              </button>
            );
          }
          return (
            <button
              key={t.id}
              onClick={() => navigate(t.path)}
              aria-label={t.label}
              aria-current={isActive ? 'page' : undefined}
              className="flex flex-col items-center justify-center gap-1 py-1.5 px-3 rounded-xl transition-colors flex-1"
            >
              <t.icon
                size={22}
                className={cn('transition-all', isActive ? 'text-[rgb(var(--primary))] scale-110' : 'text-faint')}
                strokeWidth={isActive ? 2.4 : 2}
              />
              <span className={cn('text-[10px] font-semibold transition-colors', isActive ? 'text-[rgb(var(--primary))]' : 'text-faint')}>{t.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
