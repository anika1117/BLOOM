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
  takeaways: string[];
  evidenceNote: string;
  references: EducationReference[];
  relatedArticleIds: string[];
}

export interface EducationReference {
  title: string;
  detail: string;
  knowledgeDocument: string;
  url: string;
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
    takeaways: ['Insulin helps move glucose into cells.', 'PCOS and insulin resistance can be associated, but routine insulin assays are not used to diagnose PCOS.', 'Choose sustainable habits with a health professional if you need tailored support.'],
    evidenceNote: 'Lifestyle support is part of PCOS care, but individual results vary. Commonly available insulin assays have limited clinical relevance for routine care.',
    references: [{ title: '2023 International Evidence-based PCOS Guideline', detail: 'Sections 1.9 and 3.1: metabolic assessment and lifestyle care.', knowledgeDocument: '01_International_PCOS_Guideline_2023.pdf', url: 'https://www.monash.edu/__data/assets/pdf_file/0003/3379521/Evidence-Based-Guidelines-2023.pdf' }],
    relatedArticleIds: ['pcos_diagnosis', 'pcos_nutrition_protein_fibre'],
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
    takeaways: ['Aim for meals that are satisfying and varied.', 'Include foods you enjoy and can access.', 'Avoid restrictive plans unless a clinician or dietitian recommends an appropriate plan.'],
    evidenceNote: 'The guideline does not support one diet composition as best for PCOS outcomes. Use the plate idea as a flexible illustration, not a required ratio or treatment.',
    references: [{ title: '2023 International Evidence-based PCOS Guideline', detail: 'Section 3.3: dietary intervention and flexible, sustainable eating.', knowledgeDocument: '01_International_PCOS_Guideline_2023.pdf; 02_PCOS_Nutrition_Interventions.pdf', url: 'https://integration.asrm.org/practice-guidance/practice-committee-documents/recommendations-from-the-2023-international-evidence-based-guideline-for-the-assessment-and-management-of-polycystic-ovary-syndrome/' }],
    relatedArticleIds: ['pcos_nutrition_protein_fibre', 'insulin_resistance'],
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
    takeaways: ['Some activity is better than none.', 'Choose movement that fits your preferences and abilities.', 'Health benefits can occur without weight loss.'],
    evidenceNote: 'The guideline does not identify one exercise type or intensity as superior for PCOS outcomes. Keep strength and cardio as practical options, not a required prescription.',
    references: [{ title: '2023 International Evidence-based PCOS Guideline', detail: 'Sections 3.1 and 3.4: lifestyle and exercise intervention.', knowledgeDocument: '01_International_PCOS_Guideline_2023.pdf; 08_PCOS_Lifestyle_Algorithm.pdf', url: 'https://integration.asrm.org/practice-guidance/practice-committee-documents/recommendations-from-the-2023-international-evidence-based-guideline-for-the-assessment-and-management-of-polycystic-ovary-syndrome/' }],
    relatedArticleIds: ['pcos_strength_cardio', 'pcos_nutrition_protein_fibre'],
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
    takeaways: ['Keep a regular sleep schedule where possible.', 'Mention persistent unrefreshing sleep or daytime tiredness to a clinician.', 'Sleep apnoea is one possible cause, not the explanation for every sleep problem.'],
    evidenceNote: 'Evidence links PCOS with increased obstructive sleep apnoea prevalence. The guideline supports symptom assessment; it does not establish that everyone with PCOS has apnoea or needs testing.',
    references: [{ title: '2023 International Evidence-based PCOS Guideline', detail: 'Section 1.10: obstructive sleep apnoea.', knowledgeDocument: '01_International_PCOS_Guideline_2023.pdf', url: 'https://www.monash.edu/__data/assets/pdf_file/0003/3379521/Evidence-Based-Guidelines-2023.pdf' }],
    relatedArticleIds: ['pcos_sleep_apnoea', 'pcos_emotional_wellbeing'],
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
    takeaways: ['Stress support can be part of whole-person care.', 'There is no personal failure in having PCOS-related emotional strain.', 'Ask for professional support if distress persists or affects daily life.'],
    evidenceNote: 'Emotional wellbeing concerns are recognized in PCOS guidance. The relationship between stress, hormones and cycles is complex; breathing exercises are a coping option, not a PCOS treatment.',
    references: [{ title: '2023 International Evidence-based PCOS Guideline', detail: 'Sections 2.1–2.7: quality of life, mental health screening and psychological support.', knowledgeDocument: '01_International_PCOS_Guideline_2023.pdf; 07_PCOS_Emotional_Wellbeing.pdf', url: 'https://integration.asrm.org/practice-guidance/practice-committee-documents/recommendations-from-the-2023-international-evidence-based-guideline-for-the-assessment-and-management-of-polycystic-ovary-syndrome/' }],
    relatedArticleIds: ['pcos_emotional_wellbeing', 'pcos_sleep_apnoea'],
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
    takeaways: ['A 28-day cycle and day-14 ovulation are not universal.', 'Record your own bleeding and symptoms over time.', 'Use tracking as information for your care team, not as a diagnosis.'],
    evidenceNote: 'The four-phase description is a simplified teaching model. Cycle length and ovulation timing vary, and may be less predictable with PCOS.',
    references: [{ title: 'Monash PCOS GP Tool', detail: 'Cycle and ovulatory dysfunction assessment.', knowledgeDocument: '05_Monash_PCOS_GP_Tool.pdf; 06_Monash_PCOS_Assessment_Algorithm.pdf', url: 'https://www.monash.edu/medicine/mchri/pcos/resources' }],
    relatedArticleIds: ['pcos_diagnosis', 'pcos_fertility_ovulation'],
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
    takeaways: ['Seeds can be nutritious foods without being timed to cycle phases.', 'Do not treat seed rotation as a proven hormone therapy.', 'Ask a clinician about supplements or dietary changes if you have allergies or medical needs.'],
    evidenceNote: 'Evidence for cycle-timed seed rotation as a PCOS treatment is uncertain and is not established by the international guideline. The broader nutrition literature is still developing.',
    references: [{ title: '2023 International Evidence-based PCOS Guideline', detail: 'Section 3.3: no single diet composition is established as superior.', knowledgeDocument: '01_International_PCOS_Guideline_2023.pdf; 02_PCOS_Nutrition_Interventions.pdf', url: 'https://integration.asrm.org/practice-guidance/practice-committee-documents/recommendations-from-the-2023-international-evidence-based-guideline-for-the-assessment-and-management-of-polycystic-ovary-syndrome/' }],
    relatedArticleIds: ['pcos_nutrition_protein_fibre', 'cycle_phases'],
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
    takeaways: ['Seek care for persistent or concerning symptoms.', 'Bring questions and cycle notes to appointments.', 'A clinician can help decide which tests or follow-up are appropriate.'],
    evidenceNote: 'Care needs are individual. This overview cannot set a diagnosis or replace local medical advice.',
    references: [{ title: '2023 International Evidence-based PCOS Guideline', detail: 'Diagnostic assessment, risk assessment and models of care.', knowledgeDocument: '01_International_PCOS_Guideline_2023.pdf; 05_Monash_PCOS_GP_Tool.pdf', url: 'https://www.monash.edu/medicine/mchri/pcos/resources' }],
    relatedArticleIds: ['pcos_diagnosis', 'pcos_treatments'],
  },
  {
    id: 'pcos_diagnosis',
    title: 'Understanding PCOS diagnosis and hormone tests',
    category: 'medical',
    readMins: 5,
    emoji: '🧪',
    excerpt: 'PCOS diagnosis uses a combination of cycle patterns, androgen features and, when needed, imaging or AMH testing.',
    body: [
      'There is no single blood test that confirms PCOS. A clinician considers your menstrual and ovulation history, signs of higher androgen levels (such as excess facial hair or acne), and relevant test results. Other conditions that can look similar may need to be ruled out.',
      'For adults, the 2023 international guideline uses two of three features: ovulatory dysfunction, clinical or biochemical hyperandrogenism, and polycystic ovarian morphology. In adults, ultrasound or an AMH blood test may help establish the third feature when needed. If irregular cycles and hyperandrogenism are already present, ultrasound or AMH is not necessary just to make the diagnosis.',
      'AMH is not a stand-alone PCOS test. The guideline does not recommend using ultrasound or AMH to diagnose adolescents because normal development can overlap with PCOS features. Hormone results also need context: medicines, age and the timing of tests can affect interpretation.',
      'Insulin resistance is relevant to PCOS, but routinely available insulin assays are not recommended for routine clinical assessment. A clinician may instead discuss appropriate glucose and cardiovascular risk checks based on your health and local guidance.',
    ],
    takeaways: ['Diagnosis combines features and excludes other causes; no single test is definitive.', 'AMH is an adult alternative to ultrasound for ovarian morphology in the diagnostic pathway, not a standalone test.', 'Ask what each test checks and how age, medication and cycle timing affect results.'],
    evidenceNote: 'The adult diagnostic framework is guideline-based. Adolescents need a different approach; ultrasound and AMH should not be used to diagnose PCOS in adolescents. Test selection remains clinical.',
    references: [
      { title: '2023 International Evidence-based PCOS Guideline', detail: 'Sections 1.1-1.5: diagnostic criteria, androgen tests and AMH.', knowledgeDocument: '01_International_PCOS_Guideline_2023.pdf; 03_PCOS_Guideline_Recommendations_2023..pdf', url: 'https://integration.asrm.org/practice-guidance/practice-committee-documents/recommendations-from-the-2023-international-evidence-based-guideline-for-the-assessment-and-management-of-polycystic-ovary-syndrome/' },
      { title: 'Monash PCOS Assessment Algorithm', detail: 'Diagnostic criteria and assessment pathway.', knowledgeDocument: '06_Monash_PCOS_Assessment_Algorithm.pdf', url: 'https://www.monash.edu/medicine/mchri/pcos/resources' },
      { title: 'WHO: Polycystic ovary syndrome', detail: 'Diagnosis overview and reminder that ovarian cysts are not required.', knowledgeDocument: '04_WHO_PCOS_Fact_Sheet_2026.pdf', url: 'https://www.who.int/news-room/fact-sheets/detail/polycystic-ovary-syndrome' },
    ],
    relatedArticleIds: ['when_to_see_doctor', 'cycle_phases', 'pcos_treatments'],
  },
  {
    id: 'pcos_nutrition_protein_fibre',
    title: 'PCOS nutrition: protein, fibre and carbohydrates',
    category: 'nutrition',
    readMins: 5,
    emoji: '🥗',
    excerpt: 'Build satisfying meals with familiar foods; there is no single PCOS diet or need to eliminate carbohydrates.',
    body: [
      'PCOS nutrition advice does not need to mean strict rules. The international guideline found no evidence that one diet composition is best for PCOS outcomes. It supports sustainable healthy eating shaped around a person\'s preferences, goals, culture and access to food.',
      'Protein, fibre and carbohydrates all have a place. Vegetarian protein examples include dal, chana, rajma, soy foods such as tofu, paneer, curd, and nuts or seeds. Fibre can come from beans and lentils, vegetables, fruit, and whole grains. Familiar carbohydrate foods might include rice, roti, millet, oats or potatoes; portions and combinations can be adjusted to appetite, routine and clinical needs.',
      'A practical Indian vegetarian meal could pair rice or roti with dal or chana, vegetables and curd or tofu if those foods suit you. Another option is idli or dosa with sambar and a vegetable side. These are everyday examples, not PCOS-specific prescriptions or a guarantee of a hormone effect.',
      'Research has tested many dietary patterns, including higher-protein, lower-glycaemic-index and other approaches. Results are varied, and more long-term research is needed. Avoid cutting out whole food groups or following an eating plan that feels unsustainable without advice from a qualified dietitian or clinician.',
    ],
    takeaways: ['You do not need to eliminate carbohydrates to eat well with PCOS.', 'Use dal, beans, soy, dairy or nuts as vegetarian protein options, alongside fibre-rich foods.', 'Choose a flexible pattern that fits your budget, culture, appetite and health needs.'],
    evidenceNote: 'Established: sustainable healthy eating tailored to preferences is recommended. Uncertain: evidence does not establish a superior protein, fibre or carbohydrate ratio, or prove that the listed Indian meals treat PCOS.',
    references: [
      { title: '2023 International Evidence-based PCOS Guideline', detail: 'Section 3.3: no single diet composition is established as superior.', knowledgeDocument: '01_International_PCOS_Guideline_2023.pdf; 03_PCOS_Guideline_Recommendations_2023..pdf', url: 'https://integration.asrm.org/practice-guidance/practice-committee-documents/recommendations-from-the-2023-international-evidence-based-guideline-for-the-assessment-and-management-of-polycystic-ovary-syndrome/' },
      { title: 'Nutrition interventions in women with PCOS: a systematic review (2026)', detail: 'Review of varied dietary interventions; it does not establish a universal best meal plan.', knowledgeDocument: '02_PCOS_Nutrition_Interventions.pdf', url: 'https://doi.org/10.1007/s00394-026-04030-7' },
    ],
    relatedArticleIds: ['pcos_plate', 'insulin_resistance', 'seed_rotation'],
  },
  {
    id: 'pcos_strength_cardio',
    title: 'Strength training and cardio for PCOS',
    category: 'movement',
    readMins: 4,
    emoji: '🏃‍♀️',
    excerpt: 'Walking, cycling, dancing, resistance bands and weights are all possible ways to move; choose what works for you.',
    body: [
      'Physical activity can support health in PCOS. The international guideline does not find one exercise type or intensity superior for PCOS outcomes. It recommends sustainable activity based on a person\'s preferences and goals, and notes that doing some activity is better than none.',
      'Cardio activities use larger muscle groups continuously: examples include walking, cycling, swimming or dancing. Strength training challenges muscles with bodyweight movements, resistance bands or weights. Many people enjoy a mix, but a mix is not a requirement for everyone.',
      'Start at a level that feels manageable and adapt for pain, fatigue, disability, schedule, access and experience. Rest days and gradual progression are reasonable. Health benefits can occur even without weight loss, so movement does not need to be framed as earning food or changing body size.',
      'If you have a health condition, are returning after a long break, or are unsure what is safe for you, ask a clinician or qualified exercise professional for individual guidance.',
    ],
    takeaways: ['Pick an activity you can access and enjoy.', 'Cardio and strength work are options, not a required PCOS formula.', 'Begin gently and adapt movement to your abilities and health.'],
    evidenceNote: 'Established: physical activity is recommended for health. Uncertain: current PCOS evidence does not show that one exercise type or intensity is best for everyone.',
    references: [
      { title: '2023 International Evidence-based PCOS Guideline', detail: 'Sections 3.1 and 3.4: lifestyle and exercise; individualized, sustainable activity.', knowledgeDocument: '01_International_PCOS_Guideline_2023.pdf; 03_PCOS_Guideline_Recommendations_2023..pdf', url: 'https://integration.asrm.org/practice-guidance/practice-committee-documents/recommendations-from-the-2023-international-evidence-based-guideline-for-the-assessment-and-management-of-polycystic-ovary-syndrome/' },
      { title: 'Monash PCOS Lifestyle Algorithm', detail: 'Lifestyle intervention overview.', knowledgeDocument: '08_PCOS_Lifestyle_Algorithm.pdf', url: 'https://www.monash.edu/medicine/mchri/pcos/resources' },
    ],
    relatedArticleIds: ['movement_matters', 'pcos_nutrition_protein_fibre', 'pcos_emotional_wellbeing'],
  },
  {
    id: 'pcos_emotional_wellbeing',
    title: 'PCOS and emotional wellbeing',
    category: 'mind',
    readMins: 4,
    emoji: '💛',
    excerpt: 'PCOS can affect confidence and quality of life. Emotional support is part of whole-person care.',
    body: [
      'PCOS is associated with emotional and quality-of-life concerns, including depression, anxiety, body-image distress and disordered eating. These experiences are not a personal failing, and they deserve care alongside physical symptoms.',
      'Guidelines recommend that clinicians screen for depression and anxiety using validated tools and offer further assessment or referral when symptoms are found. Psychological therapy may be appropriate for diagnosed mental-health conditions, guided by local care recommendations and the person\'s preferences.',
      'You can tell a clinician how symptoms affect work, relationships, sleep, eating or daily activities. If talking feels difficult, writing down what has changed or bringing a trusted person may help. Support groups and trusted people can complement professional care, but they do not replace it when symptoms are persistent or severe.',
      'If you may harm yourself or feel unsafe, contact local emergency services or a crisis support service now, and tell someone you trust.',
    ],
    takeaways: ['Emotional wellbeing belongs in PCOS care.', 'Ask a clinician for mental-health screening or support if distress is affecting daily life.', 'Seek urgent local support if you feel at risk of harming yourself.'],
    evidenceNote: 'The association between PCOS and mental-health concerns is established in guideline recommendations. It does not mean every person with PCOS will experience depression or anxiety, or that PCOS is the only cause.',
    references: [
      { title: '2023 International Evidence-based PCOS Guideline', detail: 'Sections 2.1-2.7: quality of life, depression, anxiety and psychological therapy.', knowledgeDocument: '01_International_PCOS_Guideline_2023.pdf; 07_PCOS_Emotional_Wellbeing.pdf', url: 'https://integration.asrm.org/practice-guidance/practice-committee-documents/recommendations-from-the-2023-international-evidence-based-guideline-for-the-assessment-and-management-of-polycystic-ovary-syndrome/' },
      { title: 'WHO: Polycystic ovary syndrome', detail: 'PCOS, quality of life and emotional wellbeing.', knowledgeDocument: '04_WHO_PCOS_Fact_Sheet_2026.pdf', url: 'https://www.who.int/news-room/fact-sheets/detail/polycystic-ovary-syndrome' },
    ],
    relatedArticleIds: ['stress_cortisol', 'pcos_sleep_apnoea', 'movement_matters'],
  },
  {
    id: 'pcos_sleep_apnoea',
    title: 'Sleep problems and PCOS: sleep apnoea awareness',
    category: 'sleep',
    readMins: 4,
    emoji: '🌙',
    excerpt: 'Persistent snoring, unrefreshing sleep or daytime sleepiness can be worth discussing with a clinician.',
    body: [
      'Sleep problems can have many causes. The PCOS guideline reports a higher prevalence of obstructive sleep apnoea (OSA) in people with PCOS, including independent of BMI. OSA is a condition where breathing is repeatedly interrupted during sleep; it cannot be diagnosed from symptoms alone.',
      'The guideline recommends asking about symptoms such as snoring together with waking unrefreshed, daytime sleepiness or fatigue. If these occur, a clinician can use a validated screening tool or refer for further assessment. A formal sleep study is used to diagnose OSA.',
      'This does not mean that everyone with PCOS has sleep apnoea or needs a sleep study. Sleep schedule, stress, caregiving, medicines and other health conditions can also affect sleep. A consistent wind-down routine may help general sleep habits, but it does not replace assessment when symptoms persist.',
    ],
    takeaways: ['Mention persistent snoring plus unrefreshing sleep or daytime sleepiness to a clinician.', 'A sleep study, not this article, is used to diagnose sleep apnoea.', 'Sleep apnoea is one possible cause among many; PCOS alone does not confirm it.'],
    evidenceNote: 'The association and symptom-assessment recommendation are guideline-based. Broad screening solely for hoped-for metabolic benefits is not established; symptom-led assessment is recommended.',
    references: [
      { title: '2023 International Evidence-based PCOS Guideline', detail: 'Section 1.10: obstructive sleep apnoea and symptom assessment.', knowledgeDocument: '01_International_PCOS_Guideline_2023.pdf', url: 'https://www.monash.edu/__data/assets/pdf_file/0003/3379521/Evidence-Based-Guidelines-2023.pdf' },
      { title: 'WHO: Polycystic ovary syndrome', detail: 'Sleep apnoea listed among associated health conditions.', knowledgeDocument: '04_WHO_PCOS_Fact_Sheet_2026.pdf', url: 'https://www.who.int/news-room/fact-sheets/detail/polycystic-ovary-syndrome' },
    ],
    relatedArticleIds: ['sleep_hormones', 'pcos_emotional_wellbeing'],
  },
  {
    id: 'pcos_fertility_ovulation',
    title: 'Fertility, ovulation and PCOS',
    category: 'cycle',
    readMins: 5,
    emoji: '🌱',
    excerpt: 'Irregular ovulation can make conception less predictable, but PCOS does not mean pregnancy is impossible.',
    body: [
      'PCOS can affect how often ovulation happens. If ovulation is infrequent, it may take longer to conceive, but PCOS does not mean that pregnancy is impossible. Many people with PCOS conceive naturally or with support.',
      'Fertility care looks at more than PCOS. A clinician may discuss ovulation, age, general health and other fertility factors, including those involving a partner. If periods are irregular and you are trying to conceive, you can ask about an evaluation rather than relying on a fixed cycle-day estimate.',
      'When infertility is due to anovulation from PCOS and there are no other infertility factors, the 2023 international guideline recommends letrozole as first-line pharmacological ovulation induction. This is a clinician-guided treatment; its regulatory status differs by country, and it is not appropriate to start without medical assessment.',
      'Preconception care may include reviewing health conditions, medicines and pregnancy planning. Your clinician can explain options, uncertainties, monitoring and when to seek fertility care based on your circumstances.',
    ],
    takeaways: ['Irregular ovulation can affect timing, but PCOS does not rule out pregnancy.', 'Fertility assessment considers other factors as well as ovulation.', 'Ovulation medicines require clinician guidance; the guideline recommendation applies to a specific infertility group.'],
    evidenceNote: 'Letrozole’s first-line status is guideline-based for anovulatory infertility due to PCOS with no other infertility factors. This is not personal treatment advice and local approval varies.',
    references: [
      { title: '2023 International Evidence-based PCOS Guideline', detail: 'Chapter 5, especially sections 5.1-5.3: fertility assessment and ovulation induction.', knowledgeDocument: '01_International_PCOS_Guideline_2023.pdf; 10_PCOS_Infertility_Algorithm.pdf', url: 'https://integration.asrm.org/practice-guidance/practice-committee-documents/recommendations-from-the-2023-international-evidence-based-guideline-for-the-assessment-and-management-of-polycystic-ovary-syndrome/' },
      { title: 'WHO: Polycystic ovary syndrome', detail: 'PCOS, ovulation and fertility overview.', knowledgeDocument: '04_WHO_PCOS_Fact_Sheet_2026.pdf', url: 'https://www.who.int/news-room/fact-sheets/detail/polycystic-ovary-syndrome' },
    ],
    relatedArticleIds: ['cycle_phases', 'pcos_diagnosis', 'pcos_treatments'],
  },
  {
    id: 'pcos_treatments',
    title: 'PCOS treatments explained: metformin and contraceptives',
    category: 'medical',
    readMins: 5,
    emoji: '🩺',
    excerpt: 'Different treatments target different concerns. Choices depend on symptoms, health history and pregnancy goals.',
    body: [
      'There is no single treatment that addresses every part of PCOS. Care may combine lifestyle support, monitoring and medicines, selected around a person\'s symptoms, health risks, preferences and pregnancy plans.',
      'Combined oral contraceptive pills may be offered for irregular cycles and signs of higher androgen levels such as acne or excess hair growth. They are not suitable for everyone, do not cure PCOS, and should be discussed with a clinician who can review benefits, risks and alternatives.',
      'Metformin is a medicine that affects glucose metabolism. The guideline primarily considers it for metabolic features in PCOS; it may also be discussed in some fertility contexts, but it is not the same as ovulation-induction treatment. Gastrointestinal side effects can occur, and a clinician can discuss monitoring and whether it fits your situation.',
      'Anti-androgen medicines may be considered for selected symptoms when other approaches have not helped enough, but they can harm a fetus and require effective contraception when pregnancy is possible. Do not start, stop or change any medicine based on an article.',
    ],
    takeaways: ['Treatment depends on which concerns matter to you and whether pregnancy is a current goal.', 'Contraceptive pills and metformin have different uses and are not interchangeable.', 'Discuss risks, side effects and monitoring with a qualified clinician before changing medicines.'],
    evidenceNote: 'Uses guideline-supported treatment roles. Evidence and suitability vary by medicine and individual risk factors; this is an overview, not a recommendation to use a specific treatment.',
    references: [
      { title: '2023 International Evidence-based PCOS Guideline', detail: 'Sections 4.2-4.6: combined oral contraceptives, metformin and anti-androgens.', knowledgeDocument: '01_International_PCOS_Guideline_2023.pdf; 09_PCOS_Pharmacological_Treatment.pdf', url: 'https://integration.asrm.org/practice-guidance/practice-committee-documents/recommendations-from-the-2023-international-evidence-based-guideline-for-the-assessment-and-management-of-polycystic-ovary-syndrome/' },
      { title: 'WHO: Polycystic ovary syndrome', detail: 'Overview of treatment options and shared decision-making.', knowledgeDocument: '04_WHO_PCOS_Fact_Sheet_2026.pdf', url: 'https://www.who.int/news-room/fact-sheets/detail/polycystic-ovary-syndrome' },
    ],
    relatedArticleIds: ['when_to_see_doctor', 'pcos_fertility_ovulation', 'pcos_skin_hair'],
  },
  {
    id: 'pcos_skin_hair',
    title: 'Managing acne, excess hair growth and hair loss',
    category: 'medical',
    readMins: 4,
    emoji: '🧴',
    excerpt: 'Skin and hair changes can be distressing. Several care options exist, and a clinician can help identify the cause.',
    body: [
      'Acne, excess facial or body hair (hirsutism), and scalp hair thinning can occur with PCOS, but they can also have other causes. Acne alone does not diagnose PCOS. A clinician can review how quickly symptoms appeared, other signs and medicines, and decide whether assessment is needed.',
      'Options depend on the symptom. Acne may be managed with standard dermatology care. Combined oral contraceptive pills may help some people with acne or excess hair. Laser or other clinician-delivered hair-removal methods can help reduce unwanted hair for some people. These options have different benefits, costs and risks.',
      'Anti-androgen medicines may be considered when other approaches have not helped enough. They can affect a developing fetus, so the guideline stresses effective contraception when pregnancy is possible. Scalp hair loss can have several causes and may need a separate assessment; improvement can be gradual and is not guaranteed.',
      'If hair growth or other androgen-related changes appear rapidly or change markedly, arrange prompt medical assessment. A clinician can discuss symptom relief without assuming every skin or hair concern is caused by PCOS.',
    ],
    takeaways: ['Skin and hair symptoms are treatable, but they can have causes besides PCOS.', 'Ask about dermatology, hair-removal or hormonal options that fit your health and goals.', 'Anti-androgen medicines need clinician oversight and effective contraception if pregnancy is possible.'],
    evidenceNote: 'Combined contraceptives and laser hair reduction have guideline support for selected symptoms. Results vary; evidence for hair-loss treatment is less certain, and causes should be assessed individually.',
    references: [
      { title: '2023 International Evidence-based PCOS Guideline', detail: 'Sections 4.2, 4.6 and 4.8: symptom management, anti-androgens and hair removal.', knowledgeDocument: '01_International_PCOS_Guideline_2023.pdf; 09_PCOS_Pharmacological_Treatment.pdf', url: 'https://integration.asrm.org/practice-guidance/practice-committee-documents/recommendations-from-the-2023-international-evidence-based-guideline-for-the-assessment-and-management-of-polycystic-ovary-syndrome/' },
      { title: 'WHO: Polycystic ovary syndrome', detail: 'Common skin and hair features and broad treatment overview.', knowledgeDocument: '04_WHO_PCOS_Fact_Sheet_2026.pdf', url: 'https://www.who.int/news-room/fact-sheets/detail/polycystic-ovary-syndrome' },
    ],
    relatedArticleIds: ['pcos_treatments', 'pcos_emotional_wellbeing', 'when_to_see_doctor'],
  },
];
