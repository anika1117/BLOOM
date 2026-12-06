import type { DailyLog } from './types';
import { TARGETS } from './constants';

export function todayISO(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function isoDate(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function dateFromISO(s: string): Date {
  return new Date(s + 'T00:00:00');
}

export function addDays(d: Date, n: number): Date {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
}

export function daysBetween(a: string, b: string): number {
  return Math.round((dateFromISO(b).getTime() - dateFromISO(a).getTime()) / 86400000);
}

export function greetingFor(date = new Date()): string {
  const h = date.getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  if (h < 21) return 'Good evening';
  return 'Good night';
}

export function firstName(full: string): string {
  if (!full) return 'love';
  return full.trim().split(/\s+/)[0];
}

export function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

export function pct(value: number, target: number): number {
  if (target <= 0) return 0;
  return clamp(Math.round((value / target) * 100), 0, 100);
}

// Deterministic daily pick from a list (so the quote/challenge is stable for the day)
export function dailyPick<T>(arr: readonly T[], seed: string, date = new Date()): T {
  const dayKey = isoDate(date);
  let h = 0;
  const s = seed + dayKey;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return arr[h % arr.length];
}

export function dayLabel(dateISO: string): string {
  const d = dateFromISO(dateISO);
  return d.toLocaleDateString(undefined, { weekday: 'short' });
}

export function prettyDate(dateISO: string): string {
  const d = dateFromISO(dateISO);
  return d.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
}

export function shortDate(dateISO: string): string {
  const d = dateFromISO(dateISO);
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

// Total movement duration across walking, strength, and other activity sessions
export function totalActivityMinutes(log: Partial<DailyLog> | null | undefined): number {
  if (!log) return 0;
  return (log.walking_minutes ?? 0) + (log.strength_minutes ?? 0) + (log.activity_minutes ?? 0);
}

// Compute an overall wellness score (0–100) from a daily log
export function computeHealthScore(log: Partial<DailyLog> | null): number {
  if (!log) return 0;
  const parts: number[] = [];
  const norms: Array<[number, number]> = [
    [log.hydration_glasses ?? 0, TARGETS.hydration_glasses],
    [log.protein_g ?? 0, TARGETS.protein_g],
    [log.fibre_g ?? 0, TARGETS.fibre_g],
    [log.fruit_veg_servings ?? 0, TARGETS.fruit_veg_servings],
    [log.sleep_hours ?? 0, TARGETS.sleep_hours],
  ];
  for (const [v, t] of norms) parts.push(clamp(v / t, 0, 1));
  // Movement: either walking OR strength satisfies the daily target (not both required)
  const walkingScore = clamp((log.steps ?? 0) / TARGETS.steps, 0, 1);
  const strengthScore = clamp((log.strength_minutes ?? 0) / TARGETS.strength_minutes, 0, 1);
  const activityScore = clamp(totalActivityMinutes(log) / TARGETS.activity_minutes, 0, 1);
  parts.push(Math.max(walkingScore, strengthScore, activityScore));
  // mood bonus
  const moodScore = log.mood ? { happy: 1, calm: 0.9, motivated: 0.85, neutral: 0.6, sad: 0.4, anxious: 0.35, angry: 0.3, stressed: 0.25 }[log.mood] ?? 0.5 : 0;
  parts.push(moodScore);
  const avg = parts.reduce((a, b) => a + b, 0) / parts.length;
  return Math.round(avg * 100);
}

// MET-based calorie estimation
// Formula: calories = MET * weight_kg * duration_hours
const MET_VALUES: Record<string, number> = {
  walking: 3.5,
  strength: 5.0,
  cycling: 7.5,
  swimming: 8.0,
  yoga: 3.0,
  pilates: 3.5,
  jogging: 9.8,
  dance: 5.5,
};

export function estimateCalories(activity: string, weightKg: number | null, durationMinutes: number): number {
  const met = MET_VALUES[activity] ?? 4.0;
  const weight = weightKg ?? 65;
  const hours = durationMinutes / 60;
  return Math.round(met * weight * hours);
}

// Estimate walking calories from steps: ~0.04 cal per step per kg body weight
export function estimateStepsCalories(steps: number, weightKg: number | null): number {
  const weight = weightKg ?? 65;
  return Math.round(steps * 0.0004 * weight);
}

// Calculate BMI
export function calculateBMI(weightKg: number, heightCm: number): number {
  if (heightCm <= 0) return 0;
  const heightM = heightCm / 100;
  return +(weightKg / (heightM * heightM)).toFixed(1);
}

export function bmiCategory(bmi: number): { label: string; color: string } {
  if (bmi < 18.5) return { label: 'Underweight', color: '#ffb388' };
  if (bmi < 25) return { label: 'Healthy', color: '#2bab7c' };
  if (bmi < 30) return { label: 'Overweight', color: '#ff7335' };
  return { label: 'Obese', color: '#ff619c' };
}

export function scoreLabel(score: number): { label: string; tone: string } {
  if (score >= 80) return { label: 'Blooming', tone: '#2bab7c' };
  if (score >= 60) return { label: 'Thriving', tone: '#4fc397' };
  if (score >= 40) return { label: 'Growing', tone: '#ff85b3' };
  if (score >= 20) return { label: 'Budding', tone: '#ffb388' };
  return { label: 'Just starting', tone: '#7e8aa3' };
}

// Friendly encouragement based on progress
export function encouragement(p: number): string {
  if (p >= 100) return 'You did it — beautifully done.';
  if (p >= 75) return 'Almost there. One small step left.';
  if (p >= 50) return 'Halfway — you’re making great progress.';
  if (p >= 25) return 'A lovely start. Keep going gently.';
  if (p > 0) return 'Every bloom begins with one drop.';
  return 'Small steps create lasting habits.';
}

export function cycleDayNumber(lastStart: string | null, cycleLength = 28, today = new Date()): number | null {
  if (!lastStart) return null;
  const diff = daysBetween(lastStart, isoDate(today));
  if (diff < 0) return null;
  return (diff % cycleLength) + 1;
}

export function daysUntilPeriod(lastStart: string | null, cycleLength = 28, today = new Date()): number | null {
  if (!lastStart) return null;
  const cd = cycleDayNumber(lastStart, cycleLength, today);
  if (cd === null) return null;
  return Math.max(0, cycleLength - cd);
}

export function phaseFor(cycleDay: number | null, cycleLength = 28): { name: string; tone: string } {
  if (cycleDay === null) return { name: 'Unknown', tone: '#7e8aa3' };
  const ovulationDay = cycleLength - 14;
  const menstrualEnd = Math.min(5, Math.round(cycleLength * 0.18));
  if (cycleDay <= menstrualEnd) return { name: 'Menstrual', tone: '#ff619c' };
  if (cycleDay < ovulationDay - 1) return { name: 'Follicular', tone: '#a98dff' };
  if (cycleDay <= ovulationDay + 1) return { name: 'Ovulation', tone: '#2bab7c' };
  return { name: 'Luteal', tone: '#ffb388' };
}

export function avgCycleLength(cycles: { start_date: string }[]): number | null {
  if (cycles.length < 2) return null;
  const sorted = [...cycles].sort((a, b) => a.start_date.localeCompare(b.start_date));
  const lengths: number[] = [];
  for (let i = 0; i < sorted.length - 1; i++) {
    const len = daysBetween(sorted[i].start_date, sorted[i + 1].start_date);
    if (len > 0) lengths.push(len);
  }
  if (!lengths.length) return null;
  return Math.round(lengths.reduce((a, b) => a + b, 0) / lengths.length);
}

/**
 * Count consecutive local calendar days matching `predicate` backwards from today.
 * If `allowTodayPending` is true, an incomplete today entry does not break an ongoing streak from yesterday.
 */
export function consecutiveDayStreak(
  logs: DailyLog[],
  predicate: (log: DailyLog) => boolean,
  options?: { allowTodayPending?: boolean; maxDays?: number },
): number {
  const allowTodayPending = options?.allowTodayPending ?? false;
  const maxDays = options?.maxDays ?? Math.max(logs.length + 1, 31);
  const byDate = new Map<string, DailyLog>();
  for (const log of logs) {
    byDate.set(log.log_date, log);
  }
  const now = new Date();
  let streak = 0;
  for (let i = 0; i < maxDays; i++) {
    const key = isoDate(addDays(now, -i));
    const entry = byDate.get(key);
    if (entry && predicate(entry)) {
      streak++;
    } else if (i === 0 && allowTodayPending) {
      continue;
    } else {
      break;
    }
  }
  return streak;
}

export function formatRelative(iso: string): string {
  const d = new Date(iso);
  const diff = (Date.now() - d.getTime()) / 1000;
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

// Fibre goal based on weight (Chapter: Fibre Goal Personalization)
export function fibreGoalFor(weightKg: number | null | undefined): number {
  if (!weightKg) return 25;
  if (weightKg < 50) return 25;
  if (weightKg <= 70) return 28;
  return 30;
}

// Protein goal based on weight (~1g per kg, min 60g for PCOS)
export function proteinGoalFor(weightKg: number | null | undefined): number {
  if (!weightKg) return 75;
  return Math.max(60, Math.round(weightKg));
}

// Movement goal based on activity level
export function movementGoalFor(level: string | null | undefined): number {
  switch (level) {
    case 'sedentary': return 15;
    case 'light': return 25;
    case 'moderate': return 35;
    case 'active': return 45;
    default: return 30;
  }
}

// ============ Weight-based personalization formulas (Bloom) ============
// Daily calorie target: 22 × body weight (kg)
export function calorieTargetFor(weightKg: number | null | undefined): number {
  if (!weightKg) return 0;
  return Math.max(1200, Math.round(22 * weightKg));
}

// Daily calories to burn: 4 × body weight (kg)
export function burnTargetFor(weightKg: number | null | undefined): number {
  if (!weightKg) return 0;
  return Math.round(4 * weightKg);
}

// Daily calorie deficit target: 7 × body weight (kg)
export function deficitTargetFor(weightKg: number | null | undefined): number {
  if (!weightKg) return 0;
  return Math.round(7 * weightKg);
}

// Current deficit = (calorie target + burn) - consumed
// A positive deficit means the user is under their target (good for weight loss)
export function currentDeficit(consumed: number, target: number, burned: number): number {
  return Math.round((target + burned) - consumed);
}

// Daily energy recommendation based on weight and activity level
export function energyRecommendationFor(weightKg: number | null | undefined, activityLevel: string | null | undefined): string {
  if (!weightKg) return 'Log your weight to unlock your daily energy recommendation.';
  const base = calorieTargetFor(weightKg);
  const multiplier = activityLevel === 'active' ? 1.15 : activityLevel === 'moderate' ? 1.1 : activityLevel === 'light' ? 1.05 : 1;
  const adjusted = Math.round(base * multiplier);
  return `Aim for around ${adjusted} kcal today to support your energy and goals.`;
}
