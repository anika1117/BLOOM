import { TARGETS } from './constants';
import type { DailyLog, Profile } from './types';
import { consecutiveDayStreak, totalActivityMinutes } from './utils';

// ============ TIME-based greeting (Chapter 21) ============
export function timeGreeting(date = new Date()): { greeting: string; emoji: string } {
  const h = date.getHours();
  if (h < 5) return { greeting: 'Good night', emoji: '🌙' };
  if (h < 12) return { greeting: 'Good morning', emoji: '🌅' };
  if (h < 17) return { greeting: 'Good afternoon', emoji: '☀️' };
  if (h < 21) return { greeting: 'Good evening', emoji: '🌆' };
  return { greeting: 'Good night', emoji: '🌙' };
}

// ============ Personalised dashboard greeting ============
export function personalizedGreeting(profile: Profile | null, todayLog: DailyLog | null): { line1: string; line2: string; emoji: string } {
  const { greeting, emoji } = timeGreeting();
  const name = profile?.full_name?.split(' ')[0] ?? 'friend';

  if (!todayLog) {
    return {
      line1: `${greeting}, ${name} ${emoji}`,
      line2: profile?.streak_count && profile.streak_count > 1
        ? `Welcome back. You are on a ${profile.streak_count}-day streak — beautiful consistency.`
        : 'Welcome back. Let us make today gently count.',
      emoji,
    };
  }

  const glasses = todayLog.hydration_glasses ?? 0;
  const goal = TARGETS.hydration_glasses;
  const remaining = goal - glasses;

  if (glasses === 0) {
    return { line1: `${greeting}, ${name} ${emoji}`, line2: 'Let us begin with one refreshing glass of water.', emoji };
  }
  if (remaining === 1) {
    return { line1: `${greeting}, ${name} ${emoji}`, line2: "You are only one glass away from completing today's hydration goal.", emoji };
  }
  if (remaining <= 0) {
    return { line1: `${greeting}, ${name} ${emoji}`, line2: 'Hydration goal complete — beautifully done today.', emoji };
  }
  if (totalActivityMinutes(todayLog) === 0 && (todayLog.sleep_hours ?? 0) < 7) {
    return { line1: `${greeting}, ${name} ${emoji}`, line2: 'A gentle walk and an earlier bedtime could help today feel better.', emoji };
  }

  return { line1: `${greeting}, ${name} ${emoji}`, line2: `You are ${remaining} glasses away from your hydration goal.`, emoji };
}

// ============ Adaptive nudges (Chapter 21 rules) ============
export interface Nudge {
  id: string;
  module: 'sleep' | 'hydration' | 'mood' | 'activity' | 'nutrition';
  text: string;
  route?: string;
  priority: 'low' | 'medium' | 'high';
}

export function generateNudges(profile: Profile | null, recentLogs: DailyLog[]): Nudge[] {
  const nudges: Nudge[] = [];
  const today = recentLogs[0];
  const last7 = recentLogs.slice(0, 7);

  // Sleep: consistently late -> gentle bedtime recommendation
  const lateNights = last7.filter((l) => {
    if (!l.bedtime) return false;
    const h = Number(l.bedtime.split(':')[0]);
    return h >= 23 || h < 1;
  });
  if (lateNights.length >= 3) {
    nudges.push({
      id: 'sleep_late',
      module: 'sleep',
      text: 'You have been sleeping late recently. A slightly earlier bedtime could gently improve your energy.',
      route: '/sleep',
      priority: 'medium',
    });
  }

  // Hydration: consistently low -> encouraging educational cards, never warnings
  const lowHydration = last7.filter((l) => (l.hydration_glasses ?? 0) < TARGETS.hydration_glasses * 0.5);
  if (lowHydration.length >= 3) {
    nudges.push({
      id: 'hydration_low',
      module: 'hydration',
      text: 'Hydration has been a little lower lately. Did you know even mild dehydration affects mood and focus?',
      route: '/water',
      priority: 'low',
    });
  }

  // Mood: stress for consecutive days -> recommend calming tools
  const stressDays = last7.filter((l) => l.mood === 'stressed' || l.mood === 'anxious').length;
  if (stressDays >= 3) {
    nudges.push({
      id: 'mood_stress',
      module: 'mood',
      text: 'You have been feeling stressed for a few days. A short breathing exercise might bring some calm.',
      route: '/mood',
      priority: 'high',
    });
  }

  // Activity: no movement today and goal not met for 3+ days
  if (today && totalActivityMinutes(today) === 0) {
    const inactiveDays = last7.filter((l) => totalActivityMinutes(l) === 0).length;
    if (inactiveDays >= 3) {
      nudges.push({
        id: 'activity_low',
        module: 'activity',
        text: 'A short walk today would gently support your blood sugar and mood.',
        route: '/activity',
        priority: 'medium',
      });
    }
  }

  // Nutrition: protein consistently below 50% of goal
  const lowProtein = last7.filter((l) => (l.protein_g ?? 0) < (profile?.protein_goal_g ?? 75) * 0.5);
  if (lowProtein.length >= 3) {
    nudges.push({
      id: 'protein_low',
      module: 'nutrition',
      text: 'Adding protein to your meals can help stabilise energy and reduce cravings.',
      route: '/nutrition/protein',
      priority: 'low',
    });
  }

  return nudges;
}

// ============ Adaptive activity goal (Chapter 21) ============
export function adaptiveActivityGoal(profile: Profile | null): number {
  const level = profile?.activity_level;
  switch (level) {
    case 'sedentary': return 15;
    case 'light': return 25;
    case 'moderate': return 35;
    case 'active': return 45;
    default: return 30;
  }
}

// ============ Smart notifications (Chapter 24) ============
export interface SmartNotification {
  title: string;
  body: string;
  icon: string;
  category: string;
  actionRoute?: string;
}

export function generateSmartNotification(profile: Profile | null, todayLog: DailyLog | null, hour: number): SmartNotification | null {
  if (!profile?.reminders_enabled) return null;

  // Morning (5-11): hydration nudge
  if (hour >= 5 && hour < 12) {
    const glasses = todayLog?.hydration_glasses ?? 0;
    if (glasses === 0) {
      return { title: 'Good morning!', body: 'Let us begin today with one refreshing glass of water.', icon: '🌸', category: 'hydration', actionRoute: '/water' };
    }
  }

  // Afternoon (12-16): progress encouragement
  if (hour >= 12 && hour < 17) {
    const glasses = todayLog?.hydration_glasses ?? 0;
    const goal = TARGETS.hydration_glasses;
    const remaining = goal - glasses;
    if (remaining > 0 && remaining <= 2) {
      return { title: 'You are doing great', body: 'One more glass and today hydration goal is complete.', icon: '💧', category: 'hydration', actionRoute: '/water' };
    }
  }

  // Evening (17-20): mood check-in
  if (hour >= 17 && hour < 21) {
    if (!todayLog?.mood) {
      return { title: 'How are you feeling?', body: 'Take a moment to check in with yourself.', icon: '🌷', category: 'mood', actionRoute: '/mood' };
    }
  }

  // Night (21-24): sleep reminder
  if (hour >= 21) {
    if (profile?.preferred_sleep_time) {
      const sleepH = Number(profile.preferred_sleep_time.split(':')[0]);
      if (hour >= sleepH - 1) {
        return { title: 'Wishing you a peaceful night', body: 'Remember that good sleep supports overall wellbeing.', icon: '🌙', category: 'sleep', actionRoute: '/sleep' };
      }
    }
    return { title: 'Wishing you a peaceful night', body: 'Remember that good sleep supports overall wellbeing.', icon: '🌙', category: 'sleep', actionRoute: '/sleep' };
  }

  return null;
}

// ============ Streak calculations (Chapter 22) ============
export interface StreakInfo {
  current: number;
  label: string;
  module: string;
}

export function calcStreak(logs: DailyLog[], check: (log: DailyLog) => boolean): number {
  return consecutiveDayStreak(logs, check, { allowTodayPending: true });
}

export function allStreaks(logs: DailyLog[], goalMl: number): StreakInfo[] {
  return [
    { current: calcStreak(logs, (l) => (l.hydration_ml ?? 0) >= goalMl), label: 'Hydration', module: 'hydration' },
    { current: calcStreak(logs, (l) => (l.sleep_hours ?? 0) >= 7), label: 'Sleep', module: 'sleep' },
    { current: calcStreak(logs, (l) => (l.protein_g ?? 0) >= 75), label: 'Protein', module: 'protein' },
    { current: calcStreak(logs, (l) => !!l.mood), label: 'Mood check-in', module: 'mood' },
    { current: calcStreak(logs, (l) => totalActivityMinutes(l) > 0), label: 'Movement', module: 'activity' },
  ];
}

// ============ Broken streak messaging (Chapter 22) ============
export function brokenStreakMessage(): string {
  const messages = [
    'Every new day is a fresh beginning.',
    'Yesterday does not define today. Begin again, gently.',
    'A pause is not a stop. Welcome back to your bloom.',
    'Consistency is not about never missing — it is about returning.',
  ];
  return messages[Math.floor(Math.random() * messages.length)];
}
