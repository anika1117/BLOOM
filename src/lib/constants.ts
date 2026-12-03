import {
  Droplets, Beef, Wheat, Leaf, Apple, Dumbbell, Moon, Smile,
  HeartPulse, Brain, Pill, Sparkles, Sun, Flower2, Activity, Zap, Scale,
  type LucideIcon,
} from 'lucide-react';

// ---------- PCOS symptom catalogue ----------
export const SYMPTOMS = [
  'Irregular periods', 'Acne', 'Hair growth (face/body)', 'Hair thinning',
  'Weight gain', 'Fatigue', 'Mood swings', 'Bloating', 'Cramps',
  'Headaches', 'Skin darkening', 'Sugar cravings', 'Anxiety', 'Poor sleep',
] as const;

export const GOALS = [
  { id: 'lose_weight', label: 'Lose weight', icon: 'TrendingDown' },
  { id: 'maintain_weight', label: 'Maintain weight', icon: 'Scale' },
  { id: 'gain_weight', label: 'Gain weight', icon: 'TrendingUp' },
  { id: 'improve_energy', label: 'Improve energy', icon: 'Zap' },
  { id: 'cycle_regularity', label: 'Improve cycle regularity', icon: 'CalendarHeart' },
  { id: 'reduce_symptoms', label: 'Reduce symptoms', icon: 'HeartPulse' },
] as const;

export const DIET_OPTIONS = [
  { id: 'vegetarian', label: 'Vegetarian', emoji: '🥗' },
  { id: 'non_vegetarian', label: 'Non-vegetarian', emoji: '🍳' },
  { id: 'vegan', label: 'Vegan', emoji: '🌱' },
] as const;

export const ACTIVITY_LEVELS = [
  { id: 'sedentary', label: 'Mostly sitting', desc: 'Little or no exercise, desk-based days' },
  { id: 'light', label: 'Lightly active', desc: 'Light movement 1–3 days a week' },
  { id: 'moderate', label: 'Moderately active', desc: 'Move most days, 3–5 sessions a week' },
  { id: 'active', label: 'Very active', desc: 'Daily movement or intense training' },
] as const;

export const DIAGNOSIS_OPTIONS = [
  { id: 'diagnosed', label: 'Diagnosed by a doctor', desc: 'You received a formal PCOS diagnosis' },
  { id: 'suspected', label: 'I suspect I have it', desc: 'You notice symptoms but are unsure' },
  { id: 'not_sure', label: 'Not sure yet', desc: 'You are exploring and learning more' },
] as const;

// ---------- Daily targets (defaults; personalised in onboarding) ----------
export const TARGETS = {
  hydration_glasses: 10,
  hydration_ml: 2500,
  protein_g: 75,
  fibre_g: 25,
  carbs_g: 200,
  fat_g: 60,
  fruit_veg_servings: 5,
  activity_minutes: 30,
  strength_minutes: 40,
  sleep_hours: 8,
  steps: 10000,
};

// ---------- Mood (8 emotion cards) ----------
export const MOODS: { id: string; label: string; emoji: string; color: string }[] = [
  { id: 'happy', label: 'Happy', emoji: '😊', color: '#ff85b3' },
  { id: 'calm', label: 'Calm', emoji: '😌', color: '#4fc397' },
  { id: 'motivated', label: 'Motivated', emoji: '✨', color: '#a98dff' },
  { id: 'neutral', label: 'Neutral', emoji: '😐', color: '#7e8aa3' },
  { id: 'sad', label: 'Sad', emoji: '😢', color: '#603fbd' },
  { id: 'anxious', label: 'Anxious', emoji: '😰', color: '#ffb388' },
  { id: 'angry', label: 'Angry', emoji: '😤', color: '#ff619c' },
  { id: 'stressed', label: 'Stressed', emoji: '😩', color: '#ff7335' },
];

// ---------- Wellness modules (quick actions + nav) ----------
export interface WellnessModule {
  id: string;
  label: string;
  icon: LucideIcon;
  color: string;
  unit: string;
  target: number;
  desc: string;
}

export const MODULES: WellnessModule[] = [
  { id: 'hydration', label: 'Hydration', icon: Droplets, color: '#4fc397', unit: 'glasses', target: TARGETS.hydration_glasses, desc: 'Water helps metabolism, skin and energy' },
  { id: 'protein', label: 'Protein', icon: Beef, color: '#ff85b3', unit: 'g', target: TARGETS.protein_g, desc: 'Stabilises blood sugar and keeps you full' },
  { id: 'fibre', label: 'Fibre', icon: Leaf, color: '#2bab7c', unit: 'g', target: TARGETS.fibre_g, desc: 'Supports hormones and digestion' },
  { id: 'carbs', label: 'Carbohydrates', icon: Wheat, color: '#ffb388', unit: 'g', target: TARGETS.carbs_g, desc: 'Choose slow-release whole grains' },
  { id: 'fat', label: 'Healthy fats', icon: HeartPulse, color: '#a98dff', unit: 'g', target: TARGETS.fat_g, desc: 'Avocado, nuts and seeds nourish hormones' },
  { id: 'fruit_veg', label: 'Fruit & veg', icon: Apple, color: '#4fc397', unit: 'servings', target: TARGETS.fruit_veg_servings, desc: 'Antioxidants reduce inflammation' },
  { id: 'activity', label: 'Movement', icon: Activity, color: '#ff7335', unit: 'min', target: TARGETS.activity_minutes, desc: 'Improves insulin sensitivity' },
  { id: 'strength', label: 'Strength', icon: Dumbbell, color: '#7855e6', unit: 'min', target: TARGETS.strength_minutes, desc: 'Builds muscle and supports metabolism' },
  { id: 'sleep', label: 'Sleep', icon: Moon, color: '#603fbd', unit: 'hrs', target: TARGETS.sleep_hours, desc: 'Rest balances your hormones' },
  { id: 'mood', label: 'Mood', icon: Smile, color: '#ff619c', unit: '', target: 0, desc: 'Your feelings are welcome here' },
  { id: 'stress', label: 'Stress', icon: Brain, color: '#9070ff', unit: '', target: 0, desc: 'Lower stress lowers cortisol' },
  { id: 'medication', label: 'Medication', icon: Pill, color: '#c13364', unit: '', target: 0, desc: 'Stay on track with your plan' },
  { id: 'weight', label: 'Weight', icon: Scale, color: '#ff8c69', unit: 'kg', target: 0, desc: 'Personalises all your goals automatically' },
];

// ---------- Motivational quotes (rotates daily) ----------
export const QUOTES = [
  { text: 'Small steps create lasting habits.', author: 'Bloom' },
  { text: 'Your body is doing its best. Be kind to it today.', author: 'Bloom' },
  { text: 'Progress, not perfection, is the goal.', author: 'Bloom' },
  { text: 'You are not your symptoms. You are so much more.', author: 'Bloom' },
  { text: 'Consistency is how women bloom.', author: 'Bloom' },
  { text: 'Rest is productive too.', author: 'Bloom' },
  { id: 'cycle', text: 'Your cycle is a conversation, not a curse.', author: 'Bloom' },
  { text: 'Hydrated skin, calmer mind, steadier mood.', author: 'Bloom' },
  { text: 'One glass at a time. One walk at a time.', author: 'Bloom' },
  { text: 'Nourish, don’t restrict.', author: 'Bloom' },
];

// ---------- Daily challenges ----------
export interface Challenge {
  id: string;
  title: string;
  desc: string;
  icon: LucideIcon;
  category: 'nutrition' | 'movement' | 'mind' | 'sleep' | 'cycle';
}

export const CHALLENGES: Challenge[] = [
  { id: 'water_boost', title: 'Drink one extra glass', desc: 'Add one glass of water beyond your usual today.', icon: Droplets, category: 'nutrition' },
  { id: 'walk_15', title: 'Take a 15-minute walk', desc: 'A short walk after a meal steadies blood sugar.', icon: Sun, category: 'movement' },
  { id: 'protein_breakfast', title: 'Protein with breakfast', desc: 'Add eggs, Greek yoghurt or dal to your morning.', icon: Beef, category: 'nutrition' },
  { id: 'no_screens_30', title: '30 min screen-free before bed', desc: 'Dim the lights and let your mind wind down.', icon: Moon, category: 'mind' },
  { id: 'five_deep_breaths', title: 'Five slow breaths', desc: 'Breathe in for 4, out for 6. Repeat five times.', icon: Brain, category: 'mind' },
  { id: 'colourful_plate', title: 'A colourful plate', desc: 'Aim for three colours on your plate today.', icon: Apple, category: 'nutrition' },
  { id: 'stretch_10', title: 'Stretch for 10 minutes', desc: 'Gentle movement to ease tension and cramps.', icon: Activity, category: 'movement' },
  { id: 'gratitude_three', title: 'Name three good things', desc: 'Small gratitudes shift your whole day.', icon: Sparkles, category: 'mind' },
  { id: 'early_dinner', title: 'Early, light dinner', desc: 'Finish eating 2–3 hours before sleep.', icon: Leaf, category: 'nutrition' },
  { id: 'strength_squat', title: 'Ten bodyweight squats', desc: 'Strength training supports insulin balance.', icon: Dumbbell, category: 'movement' },
  { id: 'seed_rotation', title: 'Seed rotation check-in', desc: 'Flax or pumpkin seeds today — note your phase.', icon: Flower2, category: 'cycle' },
  { id: 'journal_3min', title: 'Three-minute journal', desc: 'Write one sentence about how you feel.', icon: Smile, category: 'mind' },
];

// ---------- Achievements ----------
export interface AchievementDef {
  id: string;
  title: string;
  desc: string;
  icon: LucideIcon;
  tier: 'bronze' | 'silver' | 'gold' | 'bloom';
  reward: string;
  emoji: string;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'first_log', title: 'First Bloom', desc: 'Logged your first day', icon: Sparkles, tier: 'bronze', reward: 'Seedling illustration', emoji: '🌸' },
  { id: 'streak_3', title: 'Growing Roots', desc: '3-day streak', icon: Flower2, tier: 'bronze', reward: 'Spring theme accent', emoji: '🌱' },
  { id: 'streak_7', title: 'Seven Days Strong', desc: '7-day streak', icon: Flower2, tier: 'silver', reward: 'Daisy illustration collection', emoji: '🌼' },
  { id: 'streak_14', title: 'Two Weeks Blooming', desc: '14-day streak', icon: Flower2, tier: 'silver', reward: 'Quote collection: Morning Light', emoji: '🌷' },
  { id: 'streak_30', title: 'A Month of Bloom', desc: '30-day streak', icon: Flower2, tier: 'gold', reward: 'Lotus wallpaper + golden badge', emoji: '🪷' },
  { id: 'streak_60', title: 'In Full Bloom', desc: '60-day streak', icon: Flower2, tier: 'bloom', reward: 'Bloom badge + premium theme', emoji: '🌺' },
  { id: 'hydration_7', title: 'Hydration Hero', desc: 'Hit hydration goal 7 days', icon: Droplets, tier: 'silver', reward: 'Water ripple animation', emoji: '💧' },
  { id: 'sleep_7', title: 'Sleep Champion', desc: 'Sleep goal 7 nights', icon: Moon, tier: 'silver', reward: 'Moonlight wallpaper', emoji: '🌙' },
  { id: 'move_7', title: 'Moving Mountains', desc: 'Movement goal 7 days', icon: Activity, tier: 'silver', reward: 'Sunrise illustration', emoji: '🌅' },
  { id: 'strength_5', title: 'Healthy Habit Builder', desc: '5 strength sessions', icon: Dumbbell, tier: 'bronze', reward: 'Strength badge', emoji: '💪' },
  { id: 'mood_7', title: 'Calm Mind', desc: '7 mood check-ins', icon: Smile, tier: 'silver', reward: 'Breathing animation unlock', emoji: '🧘‍♀️' },
  { id: 'challenges_10', title: 'Wellness Explorer', desc: 'Completed 10 challenges', icon: Zap, tier: 'gold', reward: 'Explorer badge + article unlock', emoji: '🗺️' },
  { id: 'cycle_logged', title: 'Cycle Aware', desc: 'Logged your first period', icon: HeartPulse, tier: 'bronze', reward: 'Cycle flower illustration', emoji: '🌸' },
  { id: 'medication_14', title: 'Steady Care', desc: '14-day medication streak', icon: Pill, tier: 'silver', reward: 'Care badge', emoji: '💊' },
];

// ---------- Educational library (PCOS, evidence-based) ----------
export interface EducationArticle {
  id: string;
  title: string;
  category: 'nutrition' | 'movement' | 'mind' | 'cycle' | 'medical' | 'sleep';
  readMins: number;
  excerpt: string;
  body: string[];
  emoji: string;
}

export const ARTICLES: EducationArticle[] = [
  {
    id: 'insulin_resistance',
    title: 'Understanding insulin resistance in PCOS',
    category: 'medical',
    readMins: 4,
    emoji: '🔬',
    excerpt: 'Many women with PCOS process insulin less efficiently. Small changes make a big difference.',
    body: [
      'Insulin is a hormone that moves sugar from your blood into your cells for energy. In PCOS, your cells can become less responsive to insulin — known as insulin resistance. Your body responds by making more insulin, which can signal your ovaries to produce extra androgens.',
      'The encouraging news: lifestyle changes are the first-line, evidence-based approach. Regular movement, prioritising protein and fibre, and choosing slow-release carbohydrates all improve how your body uses insulin.',
      'You don’t need to be perfect. A 15-minute walk after a meal, swapping white rice for brown, and adding protein to breakfast are small, proven steps that compound over time.',
    ],
  },
  {
    id: 'pcos_plate',
    title: 'Building a PCOS-friendly plate',
    category: 'nutrition',
    readMins: 5,
    emoji: '🥗',
    excerpt: 'A simple visual guide to balanced, blood-sugar-friendly meals — no counting required.',
    body: [
      'Aim for half your plate to be colourful vegetables, a quarter for quality protein, and a quarter for slow-release carbohydrates like whole grains, lentils or sweet potato.',
      'Add a thumb of healthy fat — olive oil, avocado, nuts or seeds. Fats help your body absorb vitamins and support hormone production.',
      'Protein and fibre slow digestion, keeping blood sugar steadier and energy more even. This is why Greek yoghurt with berries feels more satisfying than a pastry.',
      'Remember: nourishment, not restriction. Eating enough is essential — undereating can disrupt your cycle further.',
    ],
  },
  {
    id: 'movement_matters',
    title: 'Why movement helps PCOS',
    category: 'movement',
    readMins: 4,
    emoji: '🚶‍♀️',
    excerpt: 'Exercise improves insulin sensitivity more than almost anything else. Here’s how to start.',
    body: [
      'Movement makes your cells more responsive to insulin, often within hours of activity. This is one of the most direct ways exercise supports PCOS.',
      'You don’t need intense workouts. A combination of brisk walking and twice-weekly strength training is well-supported by research for improving metabolic health in PCOS.',
      'Start where you are. Even five minutes counts. Consistency at a gentle pace beats an exhausting session you can’t repeat.',
    ],
  },
  {
    id: 'sleep_hormones',
    title: 'Sleep and your hormones',
    category: 'sleep',
    readMins: 3,
    emoji: '🌙',
    excerpt: 'Poor sleep raises insulin resistance and stress hormones. Better sleep is medicine.',
    body: [
      'Sleep deprivation — even one poor night — can reduce insulin sensitivity and raise cortisol. For women with PCOS, this matters a lot.',
      'Aim for 7–9 hours. Keep a consistent sleep and wake time, even on weekends. Morning sunlight helps anchor your body clock.',
      'Dim screens an hour before bed, keep the room cool and dark, and avoid caffeine after midday if you’re sensitive.',
    ],
  },
  {
    id: 'stress_cortisol',
    title: 'Stress, cortisol and your cycle',
    category: 'mind',
    readMins: 4,
    emoji: '🧘‍♀️',
    excerpt: 'Chronic stress raises cortisol, which can affect your periods. Calming your nervous system helps.',
    body: [
      'When you’re stressed, your body produces cortisol. Chronically high cortisol can disrupt the signals between your brain and ovaries, affecting cycle regularity.',
      'You can’t remove all stress — but you can change how your body responds. Slow breathing, time in nature, and connecting with people you trust all lower stress physiology.',
      'Five minutes of slow breathing (in for 4, out for 6) activates your calming nervous system. It’s small, free, and effective.',
    ],
  },
  {
    id: 'cycle_phases',
    title: 'Your cycle, phase by phase',
    category: 'cycle',
    readMins: 5,
    emoji: '🌸',
    excerpt: 'Understand the four phases of your cycle and how to support your body in each.',
    body: [
      'Menstrual (days 1–5): Your period. Rest more, prioritise iron-rich foods, gentle movement.',
      'Follicular (days 6–13): Energy rises. Great time for strength training and trying new recipes.',
      'Ovulation (around day 14): Peak energy. Capitalise with workouts and social connection.',
      'Luteal (days 15–28): Energy may dip. Cravings are normal — lean on protein and fibre. Magnesium-rich foods like pumpkin seeds can help.',
      'Cycles vary. PCOS often makes them longer or irregular. Tracking helps you see your own pattern, not compare to a textbook.',
    ],
  },
  {
    id: 'seed_rotation',
    title: 'Seed rotation: what the evidence says',
    category: 'nutrition',
    readMins: 4,
    emoji: '🌻',
    excerpt: 'A popular natural approach. Here’s what’s known and what’s still emerging.',
    body: [
      'Seed rotation suggests flax and pumpkin seeds in the follicular phase, and sesame and sunflower seeds in the luteal phase, to support hormone balance.',
      'The evidence is limited but growing. Seeds are rich in lignans, zinc and omega-3s — all supportive of hormone health regardless of timing.',
      'Adding a tablespoon of mixed seeds daily is a safe, nourishing habit. Treat the rotation as a gentle experiment, not a rule.',
    ],
  },
  {
    id: 'when_to_see_doctor',
    title: 'When to check in with your doctor',
    category: 'medical',
    readMins: 3,
    emoji: '🩺',
    excerpt: 'Bloom supports, never replaces, your care team. Here’s when to reach out.',
    body: [
      'See your doctor if: your cycles are absent for 3+ months, you have sudden severe pain, unexplained weight changes, or symptoms that worsen.',
      'Annual check-ups matter: blood sugar, lipid panel, thyroid, and vitamin D are commonly monitored in PCOS.',
      'Bloom is a companion, not a diagnosis tool. Always consult your healthcare provider for medical decisions.',
    ],
  },
];
