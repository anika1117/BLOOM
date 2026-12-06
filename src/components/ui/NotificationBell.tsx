import { useEffect, useState, useRef } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useNav } from '@/context/NavContext';
import { fetchNotifications, markAllNotificationsRead, addNotification, hasNotificationToday } from '@/lib/notifications';
import { generateSmartNotification, type SmartNotification } from '@/lib/personalization';
import { fetchDailyLog } from '@/lib/api';
import { formatRelative } from '@/lib/utils';
import { Bell, X } from 'lucide-react';

export function NotificationBell() {
  const { user, profile } = useAuth();
  const { navigate } = useNav();
  const [notifications, setNotifications] = useState<import('@/lib/types').Notification[]>([]);
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const [loadError, setLoadError] = useState(false);
  const popRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!user) return;
    (async () => {
      try {
        setLoadError(false);
        const notifs = await fetchNotifications(user.id);
        setNotifications(notifs);
        setUnread(notifs.filter((n) => !n.read).length);
      } catch (e) {
        console.error('fetchNotifications error', e);
        setLoadError(true);
      }
    })();
  }, [user]);

  // Generate smart notification on mount + hourly check
  useEffect(() => {
    if (!user || !profile) return;

    async function checkAndNotify() {
      try {
        const hour = new Date().getHours();
        const todayLog = await fetchDailyLog(user!.id);
        const smart: SmartNotification | null = generateSmartNotification(profile, todayLog, hour);
        if (smart && !(await hasNotificationToday(user!.id, smart.category))) {
          await addNotification(user!.id, {
            title: smart.title, body: smart.body,
            category: smart.category, icon: smart.icon, actionRoute: smart.actionRoute,
          });
          const notifs = await fetchNotifications(user!.id);
          setNotifications(notifs);
          setUnread(notifs.filter((n) => !n.read).length);
        }
      } catch (e) {
        console.error('smart notification check error', e);
      }
    }

    checkAndNotify();
    const interval = setInterval(checkAndNotify, 60 * 60 * 1000); // hourly
    return () => clearInterval(interval);
  }, [user, profile]);

  // Close on outside click
  useEffect(() => {
    if (!open) return;
    function handler(e: MouseEvent) {
      if (popRef.current && !popRef.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  async function handleOpen() {
    const nextOpen = !open;
    setOpen(nextOpen);
    if (nextOpen && unread > 0 && user) {
      try {
        await markAllNotificationsRead(user.id);
        setUnread(0);
      } catch (e) {
        console.error('markAllNotificationsRead error', e);
      }
    }
  }

  function handleAction(route?: string | null) {
    if (route) navigate(route);
    setOpen(false);
  }

  return (
    <div className="relative" ref={popRef}>
      <button onClick={handleOpen} aria-label={`Notifications${unread > 0 ? `, ${unread} unread` : ''}`} className="tap-target relative grid place-items-center h-10 w-10 rounded-full hover:bg-[rgb(var(--bg-soft))] transition btn-press">
        <Bell size={20} />
        {unread > 0 && (
          <span className="absolute top-1 right-1 grid place-items-center min-w-[16px] h-4 px-1 rounded-full text-[10px] font-bold text-white gradient-bloom animate-bloom">{unread}</span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-12 w-80 max-w-[calc(100vw-2rem)] rounded-3xl border border-soft glass shadow-lg overflow-hidden animate-slide-down z-50">
          <div className="flex items-center justify-between px-4 py-3 border-b border-soft">
            <p className="font-semibold text-sm">Notifications</p>
            <button onClick={() => setOpen(false)} aria-label="Close" className="tap-target grid place-items-center h-7 w-7 rounded-lg hover:bg-[rgb(var(--bg-soft))]"><X size={14} /></button>
          </div>
          <div className="max-h-96 overflow-y-auto">
            {loadError ? (
              <div className="px-4 py-8 text-center">
                <p className="text-sm text-soft">We couldn't load notifications right now.</p>
              </div>
            ) : notifications.length === 0 ? (
              <div className="px-4 py-8 text-center">
                <span className="text-3xl block mb-2">🌸</span>
                <p className="text-sm text-soft">No notifications yet. Bloom will gently remind you when it's time.</p>
              </div>
            ) : (
              notifications.map((n) => (
                <button key={n.id} onClick={() => handleAction(n.action_route)} className="w-full text-left px-4 py-3 border-b border-soft last:border-0 hover:bg-[rgb(var(--bg-soft))] transition">
                  <div className="flex items-start gap-2.5">
                    <span className="text-xl shrink-0">{n.icon}</span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold">{n.title}</p>
                      <p className="text-xs text-soft mt-0.5">{n.body}</p>
                      <p className="text-[10px] text-faint mt-1">{formatRelative(n.created_at)}</p>
                    </div>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
