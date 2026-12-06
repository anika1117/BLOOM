import { useEffect, useRef } from 'react';
import { useAuth } from '@/context/AuthContext';
import { addNotification, hasNotificationToday } from '@/lib/notifications';
import { fetchDailyLog } from '@/lib/api';
import { TARGETS } from '@/lib/constants';
import { todayISO, totalActivityMinutes } from '@/lib/utils';

export function useNotificationScheduler() {
  const { profile, user } = useAuth();
  const lastRun = useRef<string>('');

  useEffect(() => {
    if (!user || !profile || !profile.reminders_enabled) return;
    const today = todayISO();
    if (lastRun.current === today) return;
    lastRun.current = today;

    const prefs = profile.notification_prefs ?? { daily: true, reminders: true, cycle: true, insights: true };

    (async () => {
      try {
        const log = await fetchDailyLog(user.id, today);

        const gaps: { id: string; title: string; body: string; icon: string; route: string }[] = [];

        if (prefs.reminders && (log?.hydration_glasses ?? 0) < TARGETS.hydration_glasses) {
          gaps.push({ id: 'hydration', title: 'Time for a glass of water', body: `You're at ${log?.hydration_glasses ?? 0} of ${TARGETS.hydration_glasses} glasses today.`, icon: '💧', route: '/water' });
        }
        if (prefs.reminders && totalActivityMinutes(log) < TARGETS.activity_minutes) {
          gaps.push({ id: 'activity', title: 'A little movement?', body: `Even a short walk helps your hormones. Aim for ${TARGETS.activity_minutes} minutes.`, icon: '🚶‍♀️', route: '/activity' });
        }
        if (prefs.reminders && !log?.mood) {
          gaps.push({ id: 'mood', title: 'How are you feeling?', body: 'A quick mood check-in helps you spot patterns.', icon: '💭', route: '/mood' });
        }
        if (prefs.reminders && !log?.sleep_hours) {
          gaps.push({ id: 'sleep', title: "Log last night's sleep", body: "Sleep quality affects everything — let's track it.", icon: '🌙', route: '/sleep' });
        }

        for (const gap of gaps) {
          const already = await hasNotificationToday(user.id, `reminder_${gap.id}`);
          if (!already) {
            await addNotification(user.id, { title: gap.title, body: gap.body, category: `reminder_${gap.id}`, icon: gap.icon, actionRoute: gap.route });
          }
        }
      } catch (e) {
        console.error('notification scheduler error', e);
        lastRun.current = '';
      }
    })();
  }, [user, profile]);
}
