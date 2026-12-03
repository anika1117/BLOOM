// Centralized activity-calorie calculation engine (MET-based).
// Formula: kcal = MET × 3.5 × weight_kg / 200 × minutes
// MET values from the Compendium of Physical Activities. One source of truth for
// every activity screen, preview and report.

export type Intensity = 'light' | 'moderate' | 'vigorous';
export type Pace = 'slow' | 'moderate' | 'fast';
export type ActivityType =
  | 'walking' | 'strength' | 'cycling' | 'swimming'
  | 'yoga' | 'running' | 'dance';

export interface MetKey {
  type: ActivityType;
  subtype?: string;
  intensity?: Intensity | Pace;
}

export interface CalorieInput extends MetKey {
  weightKg: number | null;
  durationMinutes: number;
}

export interface CalorieResult {
  estimatedCalories: number;
  met: number | null;
  method: string;
  weightUsed: number;
}

export interface CalcAudit {
  method: 'met_compendium';
  formula: 'MET × 3.5 × kg / 200 × min';
  met: number | null;
  weight_kg: number | null;
  duration_minutes: number;
  subtype: string | null;
  intensity: string | null;
  note?: string;
}

// ----- MET reference table (Compendium of Physical Activities) -----
// Walking cadence model: steps per minute by pace.
export const WALKING_CADENCE: Record<Pace, number> = {
  slow: 80,
  moderate: 100,
  fast: 120,
};

// METs by activity. Where intensity/subtype matters, nested maps.
export const MET_TABLE: Record<ActivityType, {
  base: number;
  byIntensity?: Record<Intensity, number>;
  bySubtype?: Record<string, number | Record<Intensity, number>>;
}> = {
  walking: {
    // 3.5 slow / 4.3 moderate / 5.0 brisk (compendium 17152/17170/17190)
    byIntensity: { light: 3.5, moderate: 4.3, vigorous: 5.0 },
    base: 4.3,
  },
  strength: {
    // general free weights 3.5, vigorous/resistance 6.0, circuit 4.8–8.0
    bySubtype: {
      general: { light: 3.0, moderate: 3.5, vigorous: 5.0 },
      weightlifting: { light: 3.0, moderate: 3.5, vigorous: 6.0 },
      resistance: { light: 3.5, moderate: 4.8, vigorous: 6.0 },
      bodyweight: { light: 3.5, moderate: 4.0, vigorous: 5.0 },
      circuit: { light: 4.3, moderate: 6.0, vigorous: 8.0 },
      hiit: { light: 6.0, moderate: 7.0, vigorous: 8.0 },
    },
    base: 3.5,
  },
  cycling: {
    // <10mph 4.0, 10-11.9mph 6.8, 12-13.9mph 8.0, 14-15.9mph 10, 16-19mph 12, >20mph 15.8
    base: 6.8,
    byIntensity: { light: 4.0, moderate: 6.8, vigorous: 10.0 },
  },
  swimming: {
    bySubtype: {
      freestyle: { light: 5.8, moderate: 8.3, vigorous: 9.8 },
      breaststroke: { light: 6.3, moderate: 7.8, vigorous: 9.8 },
      backstroke: { light: 5.0, moderate: 6.8, vigorous: 8.0 },
      butterfly: { light: 9.8, moderate: 11.0, vigorous: 13.8 },
      recreational: { light: 4.8, moderate: 5.8, vigorous: 7.0 },
    },
    base: 5.8,
  },
  yoga: {
    bySubtype: {
      hatha: { light: 2.5, moderate: 3.0, vigorous: 4.0 },
      vinyasa: { light: 3.0, moderate: 4.0, vigorous: 5.0 },
      power: { light: 4.0, moderate: 5.0, vigorous: 6.0 },
      ashtanga: { light: 4.0, moderate: 4.5, vigorous: 5.5 },
      restorative: { light: 1.5, moderate: 2.0, vigorous: 2.5 },
      gentle: { light: 2.0, moderate: 2.5, vigorous: 3.0 },
      general: { light: 2.5, moderate: 3.0, vigorous: 4.0 },
    },
    base: 3.0,
  },
  running: {
    // 8 km/h 8.3 … 12.8 km/h 11.8, 14.5+ km/h 14.5
    byIntensity: { light: 8.3, moderate: 9.8, vigorous: 11.8 },
    base: 9.8,
  },
  dance: {
    bySubtype: {
      general: { light: 3.5, moderate: 5.0, vigorous: 7.0 },
      zumba: { light: 5.0, moderate: 6.8, vigorous: 8.0 },
      aerobic: { light: 5.0, moderate: 6.8, vigorous: 7.3 },
      hi_dance: { light: 6.0, moderate: 7.3, vigorous: 8.5 },
      light_dance: { light: 3.0, moderate: 3.5, vigorous: 5.0 },
    },
    base: 5.0,
  },
};

// Map walking pace to intensity so shared MET rows apply.
const PACE_TO_INTENSITY: Record<Pace, Intensity> = {
  slow: 'light',
  moderate: 'moderate',
  fast: 'vigorous',
};

function metFor({ type, subtype, intensity }: MetKey): number | null {
  const entry = MET_TABLE[type];
  if (!entry) return null;
  const effectiveIntensity: Intensity | undefined =
    intensity === 'slow' || intensity === 'fast'
      ? PACE_TO_INTENSITY[intensity]
      : (intensity as Intensity | undefined);
  if (entry.bySubtype && subtype && entry.bySubtype[subtype]) {
    const v = entry.bySubtype[subtype];
    if (typeof v === 'number') return v;
    if (effectiveIntensity) return v[effectiveIntensity];
    return v.moderate;
  }
  if (entry.byIntensity) {
    return effectiveIntensity ? entry.byIntensity[effectiveIntensity] : entry.base;
  }
  return entry.base;
}

export function estimateCalories({ type, subtype, intensity, weightKg, durationMinutes }: CalorieInput): CalorieResult {
  const weight = weightKg ?? 65;
  const met = metFor({ type, subtype, intensity });
  if (met === null || durationMinutes <= 0) {
    return { estimatedCalories: 0, met: null, method: 'insufficient_info', weightUsed: weight };
  }
  const estimatedCalories = Math.round((met * 3.5 * weight) / 200 * durationMinutes);
  return { estimatedCalories, met, method: 'met_compendium', weightUsed: weight };
}

export function buildAudit(input: CalorieInput, result: CalorieResult, note?: string): CalcAudit {
  return {
    method: 'met_compendium',
    formula: 'MET × 3.5 × kg / 200 × min',
    met: result.met,
    weight_kg: input.weightKg,
    duration_minutes: input.durationMinutes,
    subtype: input.subtype ?? null,
    intensity: input.intensity ?? null,
    ...(note ? { note } : {}),
  };
}

// ----- Walking conversions (single source of truth) -----
// Steps → estimated minutes using pace cadence; minutes → estimated steps.
// Height can refine stride-based estimation (currently used only for reporting).
export function stepsToMinutes(steps: number, pace: Pace): number {
  return Math.round(steps / WALKING_CADENCE[pace]);
}

export function minutesToSteps(minutes: number, pace: Pace): number {
  return Math.round(minutes * WALKING_CADENCE[pace]);
}

export function walkingPaceToIntensity(pace: Pace): Intensity {
  return PACE_TO_INTENSITY[pace];
}

// Cycling: estimate speed from pace if user did not supply one (km/h).
export function paceToSpeedKmh(pace: Pace): number {
  switch (pace) {
    case 'slow': return 12;
    case 'fast': return 25;
    default: return 17;
  }
}

// Intensity for cycling when actual speed is known (Compendium speed bands).
export function cyclingIntensityFromSpeed(kmh: number): Intensity {
  if (kmh < 16) return 'light';
  if (kmh < 24) return 'moderate';
  return 'vigorous';
}

// Calories from steps (walking, moderate MET) — used to keep step-logged sessions
// and minute-logged sessions consistent. Steps → minutes via cadence, then MET.
export function caloriesFromSteps(steps: number, weightKg: number | null, pace: Pace = 'moderate'): number {
  const mins = stepsToMinutes(steps, pace);
  return estimateCalories({ type: 'walking', intensity: pace, weightKg, durationMinutes: mins }).estimatedCalories;
}
