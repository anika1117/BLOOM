import type { DailyLog, Profile } from './types';
import { TARGETS } from './constants';
import { cycleDayNumber, phaseFor, daysUntilPeriod, firstName, totalActivityMinutes } from './utils';

interface CoachContext {
  profile: Profile | null;
  todayLog: DailyLog | null;
  lastLogs: DailyLog[];
  lastPeriodStart: string | null;
}

interface CoachReply {
  text: string;
  suggestions: string[];
}

const acks = [
  'I hear you.',
  'Thank you for sharing that with me.',
  'That makes sense.',
  'I’m glad you told me.',
  'Mmm, I understand.',
  'I’m right here with you.',
];

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

// Rule-based, warm, evidence-aligned coach.
// NEVER gives medical diagnosis, NEVER prescribes medication, NEVER interprets lab reports.
// Always recommends speaking with a healthcare professional when appropriate.
export function coachReply(userText: string, ctx: CoachContext): CoachReply {
  const t = userText.toLowerCase();
  const name = firstName(ctx.profile?.full_name || '');
  const log = ctx.todayLog;
  const goals = ctx.profile?.goals ?? [];

  // ----- Safety guardrail: diagnosis / medication / labs
  if (/\b(diagnos|prescri|medication|medicine|drug|dose|lab|blood test|result|ultrasound|hormone test|testosterone|lh|fsh|amh|thyroid|tsh|insulin level)\b/.test(t)) {
    return {
      text: `${pick(acks)} That’s an important question, but it’s one for your healthcare provider — I’m not able to diagnose, prescribe, or interpret lab results. What I can do is help you understand your symptoms, track patterns, and prepare questions for your next appointment. Would you like help with any of those?`,
      suggestions: ['Prepare questions for my doctor', 'Track my symptoms', 'What lifestyle changes help?'],
    };
  }

  // ----- Greetings
  if (/\b(hi|hello|hey|good morning|good evening)\b/.test(t)) {
    const streak = ctx.profile?.streak_count ?? 0;
    const streakNote = streak > 2 ? ` You’re on a ${streak}-day streak — that’s real consistency.` : '';
    return {
      text: `Hi ${name}. I’m really glad you’re here.${streakNote} How are you feeling today?`,
      suggestions: ['I’m feeling tired', 'I want a gentle nudge', 'What should I focus on?'],
    };
  }

  // ----- Energy / fatigue
  if (/\b(tired|exhausted|fatigue|no energy|drained|low energy)\b/.test(t)) {
    const sleepLow = log?.sleep_hours != null && log.sleep_hours < 7;
    const sleepNote = sleepLow ? ` I notice you slept ${log!.sleep_hours}h last night — that might be part of it. ` : ' ';
    return {
      text: `${pick(acks)} Low energy is so common with PCOS — often linked to blood sugar and sleep.${sleepNote}Two gentle ideas: add protein to your next meal, and see if a 10-minute walk (even slowly) lifts the fog. Be tender with yourself today.`,
      suggestions: ['Log my sleep', 'Suggest a snack', 'I feel guilty resting'],
    };
  }

  // ----- Guilt / emotion
  if (/\b(guilty|guilt|bad|ashamed|failure|failed|lazy|hate)\b/.test(t)) {
    return {
      text: `${pick(acks)} You are not your symptoms, and you are not a failure. Bloom celebrates consistency, not perfection. What’s one tiny kind thing you could do for yourself in the next hour?`,
      suggestions: ['A glass of water', 'Three deep breaths', 'A short walk'],
    };
  }

  // ----- Cravings
  if (/\b(craving|crave|sugar|sweet|hungry|binge|snack)\b/.test(t)) {
    const cd = cycleDayNumber(ctx.lastPeriodStart ?? null, ctx.profile?.cycle_length_days ?? 28);
    const luteal = cd && cd > 14;
    const phaseNote = luteal ? ' Cravings often intensify in the luteal phase — it’s your body asking for more fuel, not a weakness.' : '';
    return {
      text: `Cravings are information, not weakness.${phaseNote} Try pairing a carb with protein or fat (apple + peanut butter, yoghurt + berries) to steady blood sugar. You’re not doing anything wrong, ${name}.`,
      suggestions: ['Log my mood', 'Tell me about cravings', 'A PCOS-friendly snack?'],
    };
  }

  // ----- Sleep
  if (/\b(sleep|insomnia|can’t sleep|awake|rest)\b/.test(t)) {
    return {
      text: `Sleep is one of the most powerful tools for PCOS — it improves insulin sensitivity and lowers cortisol. Try dimming lights an hour before bed, and a 4-6 breath (in for 4, out for 6). Shall I add a screen-free challenge to your day?`,
      suggestions: ['Add the screen-free challenge', 'Log my sleep', 'A breathing exercise'],
    };
  }

  // ----- Cycle / period
  if (/\b(period|cycle|menstrual|bleeding|cramp|late|missed|ovulat|discharge|flow)\b/.test(t)) {
    const cycleLen = ctx.profile?.cycle_length_days ?? 28;
    const cd = cycleDayNumber(ctx.lastPeriodStart ?? null, cycleLen);
    const du = daysUntilPeriod(null, cycleLen);
    const phase = phaseFor(cd, cycleLen);
    const when = du !== null ? `You’re about ${du} day${du === 1 ? '' : 's'} from your expected period (${phase.name.toLowerCase()} phase). ` : '';
    return {
      text: `${pick(acks)} ${when}PCOS cycles are often longer or irregular — that’s the condition, not you. Tracking helps you see your own pattern. Warmth, magnesium-rich foods (pumpkin seeds, dark chocolate) and gentle movement can ease cramps. If your cycle is absent for 3+ months, it’s worth checking in with your doctor.`,
      suggestions: ['Log my period', 'Foods for my phase', 'When will my period come?'],
    };
  }

  // ----- Weight
  if (/\b(weight|lose|gain|fat|kg|pounds|obese|overweight)\b/.test(t)) {
    const goalWeight = ctx.profile?.goal_weight_kg;
    const currentWeight = ctx.profile?.weight_kg;
    let goalNote = '';
    if (goalWeight && currentWeight) {
      const diff = (currentWeight - goalWeight).toFixed(1);
      goalNote = ` You’re about ${diff}kg from your goal — but remember, the journey matters more than the number.`;
    }
    return {
      text: `Weight with PCOS can feel stubborn because of insulin resistance — it’s not a willpower issue. A modest 5–10% change, through steady habits, improves symptoms meaningfully.${goalNote} We focus on consistency over speed. What feels doable this week — movement, meals, or sleep?`,
      suggestions: ['Help me move more', 'Build a better plate', 'I feel overwhelmed'],
    };
  }

  // ----- Anxiety / stress / mood
  if (/\b(anxious|anxiety|stress|stressed|worried|overwhelm|sad|depress|cry|mood|angry|frustrat)\b/.test(t)) {
    return {
      text: `${pick(acks)} Stress raises cortisol, which can affect your cycle — so caring for your mood is caring for your hormones. Try five slow breaths with me: in for 4, out for 6. You’re safe to feel whatever you’re feeling, ${name}.`,
      suggestions: ['Let’s do breathing', 'Log my mood', 'I need motivation'],
    };
  }

  // ----- Focus / what should I do — uses today's actual data
  if (/\b(focus|should i|what do|prioriti|next|start|plan)\b/.test(t)) {
    if (log) {
      const gaps: string[] = [];
      if ((log.hydration_glasses ?? 0) < TARGETS.hydration_glasses) gaps.push('a glass of water');
      if ((log.protein_g ?? 0) < (ctx.profile?.protein_goal_g ?? TARGETS.protein_g) * 0.5) gaps.push('some protein');
      if (totalActivityMinutes(log) < TARGETS.activity_minutes) gaps.push('a short walk');
      if ((log.sleep_hours ?? 0) < 7) gaps.push('an earlier bedtime');
      if (gaps.length === 0) {
        return {
          text: `Looking at your day, you’ve nourished your body beautifully, ${name}. If there’s anything left, let it be rest or a moment of joy. You’ve earned a gentle evening.`,
          suggestions: ['Read an insight', 'Set a mood note', 'Tomorrow’s plan'],
        };
      }
      return {
        text: `Here’s a gentle focus for today: ${gaps[0]}. Just one thing — no pressure. Small steps create lasting habits.`,
        suggestions: [`Log ${gaps[0]}`, 'Tell me why it matters', 'I’ll do it later'],
      };
    }
    return {
      text: `Let’s start simple, ${name}. One glass of water, one short walk, or one moment of breath — which calls to you?`,
      suggestions: ['A glass of water', 'A short walk', 'A breathing moment'],
    };
  }

  // ----- Motivation
  if (/\b(motivat|encourage|inspire|push|give up|quit|hopeless)\b/.test(t)) {
    const streak = ctx.profile?.streak_count ?? 0;
    const streakNote = streak > 0 ? ` You’re on a ${streak}-day streak — that’s not nothing. That’s resilience.` : '';
    return {
      text: `You showing up here is already progress, ${name}.${streakNote} Bloom isn’t about perfect days — it’s about returning, gently, again and again. You are building something real. One small step today?`,
      suggestions: ['See my streak', 'A daily challenge', 'A kind quote'],
    };
  }

  // ----- Food / nutrition — adapts to diet + egg preference
  if (/\b(eat|food|meal|diet|nutrition|breakfast|lunch|dinner|recipe)\b/.test(t)) {
    const diet = ctx.profile?.diet;
    const eatsEggs = ctx.profile?.eats_eggs === true;
    const vegNote = ' Think dal, paneer, tofu, Greek yoghurt, lentils, chickpeas, nuts and seeds.';
    const nonVegNote = ' Alongside the vegetarian options, chicken and fish work well too.';
    const eggNote = eatsEggs ? ' Eggs are a lovely complete protein for you.' : '';
    const dietNote = (diet === 'vegetarian' || diet === 'vegan' ? vegNote : vegNote + nonVegNote) + (diet === 'vegan' ? '' : eggNote);
    return {
      text: `A PCOS-friendly plate is half colourful veg, a quarter protein, a quarter slow-release carbs, plus a little healthy fat.${dietNote} Nourish, don’t restrict — eating enough protects your cycle.`,
      suggestions: ['Build a better plate', 'Log a meal', 'Snack ideas'],
    };
  }

  // ----- Exercise — adapts to preferred exercise
  if (/\b(exercise|workout|gym|move|walk|run|yoga|strength|train)\b/.test(t)) {
    const pref = ctx.profile?.preferred_exercise ?? 'walk';
    const prefMap: Record<string, string> = {
      walk: 'A daily walk is one of the best tools for PCOS — gentle, sustainable, and effective.',
      yoga: 'Yoga beautifully combines movement and stress reduction — both key for PCOS.',
      strength: 'Strength training improves insulin sensitivity — twice a week is a wonderful start.',
      dance: 'Dance is joyful movement — and joy lowers cortisol, which helps your hormones.',
      cycle: 'Cycling is low-impact and builds cardiovascular health gently.',
      swim: 'Swimming is gentle on joints while building endurance — lovely for PCOS.',
      pilates: 'Pilates builds core strength and mind-body awareness — great for stress too.',
      jog: 'Jogging is energising — start short and pair it with strength work.',
    };
    return {
      text: `Movement is one of the most evidence-supported tools for PCOS — it improves insulin sensitivity within hours. ${prefMap[pref] ?? ''} What sounds gentle and doable today?`,
      suggestions: ['Log a walk', 'A strength challenge', 'I feel too tired'],
    };
  }

  // ----- Goals / progress — celebrates and reminds
  if (/\b(goal|progress|how am i|improv|better|track|streak)\b/.test(t)) {
    const streak = ctx.profile?.streak_count ?? 0;
    const goalList = goals.length > 0 ? ` Your goals: ${goals.join(', ')}.` : '';
    const streakMsg = streak > 0 ? ` You’re on a ${streak}-day streak — consistency is your superpower.` : '';
    return {
      text: `Let’s celebrate your progress, ${name}.${streakMsg}${goalList} Every logged day is a vote for your future self. What would you like to focus on next?`,
      suggestions: ['What should I focus on?', 'See my report', 'A daily challenge'],
    };
  }

  // ----- Thanks
  if (/\b(thank|thanks|appreciate)\b/.test(t)) {
    return {
      text: `Always, ${name}. I’m here whenever you need me — no judgement, just support. 🌸`,
      suggestions: ['What should I focus on?', 'Tell me a quote', 'Log my day'],
    };
  }

  // ----- Default
  return {
    text: `${pick(acks)} I’m here to support you with PCOS — your habits, your cycle, your mood. What’s on your mind? You can ask me about food, movement, sleep, stress, your cycle, or your goals.`,
    suggestions: ['What should I focus on?', 'I’m feeling tired', 'Help with cravings'],
  };
}

export const COACH_GREETING = (name: string): CoachReply => ({
  text: `Hi ${firstName(name)}. I’m your Bloom coach — here to encourage, never to judge. I can help you understand your habits, track patterns, and prepare for doctor visits. How are you feeling today?`,
  suggestions: ['I want a gentle nudge', 'I’m feeling tired', 'What should I focus on?'],
});
