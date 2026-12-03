import { useNav } from '@/context/NavContext';
import { useTheme } from '@/context/ThemeContext';
import { useAuth } from '@/context/AuthContext';
import { Logo } from '@/components/ui/Logo';
import { NotificationBell } from '@/components/ui/NotificationBell';
import { Sun, Moon } from 'lucide-react';

export function AppHeader({ title }: { title?: string }) {
  const { navigate } = useNav();
  const { theme, toggleTheme } = useTheme();
  const { profile } = useAuth();

  return (
    <header className="sticky top-0 z-30 glass border-b border-soft safe-top">
      <div className="max-w-2xl mx-auto flex items-center justify-between px-5 py-3">
        <button onClick={() => navigate('/home')} aria-label="Home" className="flex items-center gap-2">
          <Logo size={30} />
          {title && <span className="font-display text-lg font-semibold">{title}</span>}
        </button>
        <div className="flex items-center gap-1">
          <NotificationBell />
          <button onClick={toggleTheme} aria-label="Toggle theme" className="tap-target grid place-items-center h-9 w-9 rounded-xl hover:bg-[rgb(var(--bg-soft))] transition">
            {theme === 'light' ? <Moon size={18} className="text-soft" /> : <Sun size={18} className="text-soft" />}
          </button>
          <button onClick={() => navigate('/settings')} aria-label="Profile" className="grid place-items-center h-9 w-9 rounded-xl gradient-bloom text-white text-sm font-bold ml-1">
            {(profile?.full_name || '?').charAt(0).toUpperCase()}
          </button>
        </div>
      </div>
    </header>
  );
}
