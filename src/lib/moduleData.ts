// Rich data for Water, Nutrition, and Activity modules (Chapters 11-14)

// ============ HYDRATION (Chapter 11) ============
export interface HydrationCard {
  id: string;
  type: 'tip' | 'benefit' | 'did_you_know' | 'dehydration' | 'myth' | 'fact';
  title: string;
  body: string;
  emoji: string;
}

export const HYDRATION_CARDS: HydrationCard[] = [
  { id: 'h1', type: 'tip', title: 'Today’s Tip', emoji: '💧', body: 'Start your day with a warm glass of water before anything else. It gently wakes your metabolism and hydrates after a long night.' },
  { id: 'h2', type: 'benefit', title: 'Hydration Benefit', emoji: '✨', body: 'Drinking enough water improves insulin sensitivity — especially important for women with PCOS. Even mild dehydration affects how your cells respond to sugar.' },
  { id: 'h3', type: 'did_you_know', title: 'Did You Know?', emoji: '🤔', body: 'Your body is about 60% water. Your brain is roughly 73% water — even a 2% drop can affect focus and mood.' },
  { id: 'h4', type: 'dehydration', title: 'Signs of Dehydration', emoji: '⚠️', body: 'Headaches, fatigue, dark urine, dry skin, and brain fog are early signs. If you feel hungry, try water first — thirst often masquerades as hunger.' },
  { id: 'h5', type: 'myth', title: 'Hydration Myth', emoji: '🚫', body: '“Coffee dehydrates you.” In truth, moderate coffee counts toward fluid intake. Just balance it with water, and avoid caffeine late in the day.' },
  { id: 'h6', type: 'fact', title: 'Quick Fact', emoji: '🌸', body: 'Hydrated skin looks plumper and calmer. Water supports collagen and helps flush excess androgens through your kidneys.' },
  { id: 'h7', type: 'tip', title: 'Today’s Tip', emoji: '🍋', body: 'Add a slice of lemon, cucumber, or mint to your water. It makes sipping more enjoyable and adds a gentle antioxidant boost.' },
  { id: 'h8', type: 'benefit', title: 'Hydration Benefit', emoji: '🌙', body: 'Good hydration supports better sleep quality. Your body repairs overnight and needs water to do it well.' },
  { id: 'h9', type: 'did_you_know', title: 'Did You Know?', emoji: '🩺', body: 'Women with PCOS may have higher water retention during the luteal phase. Steady hydration actually helps reduce bloating — counterintuitive but true.' },
  { id: 'h10', type: 'fact', title: 'Quick Fact', emoji: '🏃‍♀️', body: 'You lose about 500–700ml of water daily just through breathing and skin. Movement increases that — sip more on active days.' },
];

// ============ NUTRITION MODULES (Chapter 12-13) ============
export interface FoodItem {
  name: string;
  emoji: string;
  protein: number; // g per serving (approx)
  serving: string;
  veg: boolean;
  vegan?: boolean;
  egg?: boolean; // true = contains egg (shown only to egg eaters)
  benefit: string;
}

export interface NutritionModuleDef {
  id: 'protein' | 'fibre' | 'fat' | 'carbs' | 'fruit_veg';
  title: string;
  emoji: string;
  color: string;
  defaultTarget: number;
  unit: string;
  benefits: string[];
  commonMistakes: string[];
  foods: FoodItem[];
  recipes: { name: string; emoji: string; desc: string; tag: string }[];
}

export interface RecipeDetail {
  name: string;
  emoji: string;
  prepTime: string;
  difficulty: string;
  servings: number;
  veg: boolean;
  egg: boolean;
  ingredients: string[];
  instructions: string[];
  protein: string;
  fibre: string;
  calories: string;
  carbs: string;
  tip: string;
  whyPcos: string;
}

export const RECIPE_DETAILS: Record<string, RecipeDetail> = {
  'Paneer Bhurji': {
    name: 'Paneer Bhurji', emoji: '🍳', prepTime: '15 min', difficulty: 'Easy', servings: 2, veg: true, egg: false,
    ingredients: ['200g paneer, crumbled', '1 onion, finely chopped', '1 tomato, chopped', '1 tsp ginger-garlic paste', '½ tsp turmeric', '½ tsp cumin', '1 green chilli (optional)', '1 tbsp oil or ghee', 'Coriander for garnish', 'Salt to taste'],
    instructions: ['Heat oil in a pan, add cumin seeds', 'Add chopped onions and sauté until golden', 'Add ginger-garlic paste and green chilli', 'Add tomatoes and cook until soft', 'Add turmeric and salt, mix well', 'Add crumbled paneer and stir for 3-4 minutes', 'Garnish with coriander and serve hot'],
    protein: '28g', fibre: '4g', calories: '320', carbs: '12g',
    tip: 'Pair with a whole-wheat roti for complex carbs that keep blood sugar steady.',
    whyPcos: 'High protein keeps you full and reduces cravings, while turmeric has anti-inflammatory properties that support hormone balance.',
  },
  'Dal Khichdi': {
    name: 'Dal Khichdi', emoji: '🍚', prepTime: '25 min', difficulty: 'Easy', servings: 2, veg: true, egg: false,
    ingredients: ['½ cup moong dal', '½ cup brown rice', '1 onion, chopped', '1 tomato, chopped', '1 tsp cumin', '½ tsp turmeric', '1 tbsp ghee', 'Salt to taste'],
    instructions: ['Wash and soak dal and rice for 15 minutes', 'Heat ghee, add cumin seeds', 'Add onions and sauté until soft', 'Add tomatoes and turmeric', 'Add dal, rice, and 3 cups water', 'Pressure cook for 3 whistles or simmer for 20 minutes', 'Stir and serve with a drizzle of ghee'],
    protein: '15g', fibre: '8g', calories: '280', carbs: '45g',
    tip: 'Add spinach or carrots while cooking to boost fibre and micronutrients.',
    whyPcos: 'Combines protein and complex carbs for sustained energy, and is gentle on digestion while providing steady blood sugar.',
  },
  'Greek Yogurt Bowl': {
    name: 'Greek Yogurt Bowl', emoji: '🫐', prepTime: '5 min', difficulty: 'Easy', servings: 1, veg: true, egg: false,
    ingredients: ['150g Greek yogurt', '½ cup mixed berries', '1 tbsp chia seeds', '1 tbsp almonds, chopped', '½ tsp cinnamon', '1 tsp honey (optional)'],
    instructions: ['Spoon yogurt into a bowl', 'Top with berries, chia seeds, and almonds', 'Sprinkle cinnamon on top', 'Drizzle honey if desired', 'Serve immediately'],
    protein: '20g', fibre: '6g', calories: '240', carbs: '22g',
    tip: 'Use unsweetened yogurt — the berries and cinnamon provide natural sweetness.',
    whyPcos: 'Probiotics support gut health, protein stabilises blood sugar, and cinnamon helps improve insulin sensitivity.',
  },
  'Tofu Stir-fry': {
    name: 'Tofu Stir-fry', emoji: '🥘', prepTime: '20 min', difficulty: 'Easy', servings: 2, veg: true, egg: false,
    ingredients: ['200g firm tofu, cubed', '1 bell pepper, sliced', '1 cup broccoli florets', '1 carrot, julienned', '2 cloves garlic, minced', '1 tbsp soy sauce', '1 tbsp sesame oil', '1 tsp ginger', 'Sesame seeds for garnish'],
    instructions: ['Press tofu and cut into cubes', 'Heat sesame oil in a wok', 'Add tofu and pan-fry until golden', 'Remove tofu, add garlic and ginger', 'Stir-fry vegetables for 4-5 minutes', 'Return tofu, add soy sauce', 'Toss well, garnish with sesame seeds'],
    protein: '22g', fibre: '5g', calories: '290', carbs: '14g',
    tip: 'Press tofu for 15 minutes before cooking for the best texture.',
    whyPcos: 'Plant-based protein from tofu supports hormones without saturated fat, and cruciferous broccoli aids liver detoxification.',
  },
  'Overnight Oats': {
    name: 'Overnight Oats', emoji: '🌙', prepTime: '5 min + overnight', difficulty: 'Easy', servings: 1, veg: true, egg: false,
    ingredients: ['½ cup rolled oats', '1 cup milk (dairy or plant)', '1 tbsp chia seeds', '½ cup berries', '1 tbsp almond butter', '½ tsp vanilla extract', 'Pinch of cinnamon'],
    instructions: ['Combine oats, milk, and chia seeds in a jar', 'Add vanilla and cinnamon, stir well', 'Cover and refrigerate overnight', 'In the morning, top with berries and almond butter', 'Stir and enjoy cold'],
    protein: '14g', fibre: '11g', calories: '310', carbs: '42g',
    tip: 'Use unsweetened milk — the fruit adds natural sweetness and flavour.',
    whyPcos: 'Beta-glucan in oats steadies blood sugar, while chia seeds provide omega-3s and fibre that support gut health and hormone balance.',
  },
  'Flaxseed Smoothie': {
    name: 'Flaxseed Smoothie', emoji: '🥤', prepTime: '5 min', difficulty: 'Easy', servings: 1, veg: true, egg: false,
    ingredients: ['1 cup spinach', '½ cup berries', '1 tbsp ground flaxseeds', '150g yogurt', '½ banana', '½ cup water or milk'],
    instructions: ['Add all ingredients to a blender', 'Blend until smooth', 'Add more liquid if too thick', 'Pour and enjoy immediately'],
    protein: '12g', fibre: '9g', calories: '220', carbs: '32g',
    tip: 'Grind flaxseeds fresh — whole seeds pass through undigested and you lose the benefits.',
    whyPcos: 'Lignans in flaxseeds help balance estrogen, while spinach provides magnesium that supports insulin sensitivity.',
  },
  'Avocado Toast': {
    name: 'Avocado Toast', emoji: '🍞', prepTime: '10 min', difficulty: 'Easy', servings: 1, veg: true, egg: true,
    ingredients: ['1 slice whole-grain bread', '½ ripe avocado', '1 boiled egg (optional)', 'Chilli flakes', 'Lemon juice', 'Salt and pepper', '1 tsp pumpkin seeds'],
    instructions: ['Toast the bread until golden', 'Mash avocado with lemon juice, salt, and pepper', 'Spread on toast', 'Top with sliced egg if using', 'Sprinkle chilli flakes and pumpkin seeds', 'Serve immediately'],
    protein: '12g', fibre: '8g', calories: '300', carbs: '28g',
    tip: 'Choose dense, seeded bread for more fibre and slower-digesting carbs.',
    whyPcos: 'Healthy fats from avocado support hormone production, while whole grains keep blood sugar stable.',
  },
  'Chia Pudding': {
    name: 'Chia Pudding', emoji: '🍮', prepTime: '5 min + chill', difficulty: 'Easy', servings: 1, veg: true, egg: false,
    ingredients: ['3 tbsp chia seeds', '1 cup milk (dairy or plant)', '1 tsp vanilla extract', '½ cup berries', '1 tsp honey (optional)'],
    instructions: ['Whisk chia seeds, milk, and vanilla in a jar', 'Let sit for 5 minutes, then whisk again', 'Refrigerate for at least 4 hours or overnight', 'Top with berries and honey before serving'],
    protein: '10g', fibre: '12g', calories: '250', carbs: '30g',
    tip: 'Whisk twice to prevent clumps — the texture should be creamy, not lumpy.',
    whyPcos: 'Chia seeds are rich in omega-3s and fibre, supporting gut health and reducing inflammation that drives PCOS symptoms.',
  },
  'Vegetable Pulao': {
    name: 'Vegetable Pulao', emoji: '🍚', prepTime: '30 min', difficulty: 'Medium', servings: 3, veg: true, egg: false,
    ingredients: ['1 cup brown rice', '1 carrot, diced', '½ cup peas', '1 potato, diced', '1 onion, sliced', 'Whole spices (bay leaf, cinnamon, cloves)', '1 tbsp ghee', 'Salt to taste'],
    instructions: ['Soak brown rice for 20 minutes', 'Heat ghee, add whole spices', 'Add onions and sauté until golden', 'Add vegetables and rice, stir', 'Add 2 cups water and salt', 'Cover and cook on low for 20 minutes', 'Rest 5 minutes, fluff and serve'],
    protein: '8g', fibre: '6g', calories: '260', carbs: '48g',
    tip: 'Soak rice before cooking to reduce arsenic and improve digestibility.',
    whyPcos: 'Brown rice provides complex carbs with a lower glycemic index, while vegetables add fibre that slows sugar absorption.',
  },
  'Rainbow Salad': {
    name: 'Rainbow Salad', emoji: '🥗', prepTime: '15 min', difficulty: 'Easy', servings: 2, veg: true, egg: false,
    ingredients: ['2 cups spinach', '1 bell pepper, sliced', '½ cup berries', '¼ cup pumpkin seeds', '1 tbsp olive oil', '1 tsp lemon juice', '1 tbsp feta cheese', 'Salt and pepper'],
    instructions: ['Wash and arrange spinach in a bowl', 'Add sliced bell pepper and berries', 'Sprinkle pumpkin seeds and feta', 'Whisk olive oil, lemon, salt, and pepper', 'Drizzle dressing over salad', 'Toss gently and serve'],
    protein: '10g', fibre: '9g', calories: '220', carbs: '18g',
    tip: 'Massage kale or spinach with a little olive oil for 30 seconds to make it tender.',
    whyPcos: 'Antioxidants from colourful vegetables reduce inflammation, and pumpkin seeds provide zinc essential for hormone health.',
  },
};

export function getRecipeDetail(name: string): RecipeDetail | null {
  return RECIPE_DETAILS[name] ?? null;
}

export const NUTRITION_MODULES: NutritionModuleDef[] = [
  {
    id: 'protein',
    title: 'Protein',
    emoji: '🥚',
    color: '#ff85b3',
    defaultTarget: 75,
    unit: 'g',
    benefits: [
      'Stabilises blood sugar and reduces insulin spikes',
      'Keeps you fuller for longer, easing cravings',
      'Supports muscle maintenance and metabolism',
      'Provides building blocks for healthy hormones',
    ],
    commonMistakes: [
      'Skipping protein at breakfast — leads to mid-morning cravings',
      'Relying only on protein powder instead of whole foods',
      'Thinking more is always better — your body absorbs what it needs',
    ],
    foods: [
      { name: 'Paneer', emoji: '🧀', protein: 18, serving: '100g', veg: true, vegan: false, benefit: 'Versatile, high in protein and calcium' },
      { name: 'Tofu', emoji: '🥡', protein: 17, serving: '100g', veg: true, benefit: 'Plant-based complete protein, absorbs flavours' },
      { name: 'Greek Yogurt', emoji: '🥛', protein: 10, serving: '100g', veg: true, vegan: false, benefit: 'Probiotics for gut and protein in one' },
      { name: 'Lentils (Dal)', emoji: '🥣', protein: 9, serving: '100g cooked', veg: true, benefit: 'Fibre + protein, budget-friendly' },
      { name: 'Chickpeas', emoji: '🫛', protein: 8, serving: '100g cooked', veg: true, benefit: 'Slow-release carbs with protein' },
      { name: 'Milk', emoji: '🥛', protein: 8, serving: '250ml', veg: true, vegan: false, benefit: 'Easy, accessible protein source' },
      { name: 'Soy Chunks', emoji: '🌱', protein: 52, serving: '100g dry', veg: true, benefit: 'Highest plant protein per gram' },
      { name: 'Eggs', emoji: '🥚', protein: 13, serving: '2 eggs', veg: false, egg: true, benefit: 'Complete protein, choline for hormones' },
      { name: 'Chicken', emoji: '🍗', protein: 31, serving: '100g', veg: false, benefit: 'Lean, high-quality protein' },
      { name: 'Fish', emoji: '🐟', protein: 25, serving: '100g', veg: false, benefit: 'Omega-3s reduce inflammation' },
    ],
    recipes: [
      { name: 'Paneer Bhurji', emoji: '🍳', desc: 'Scrambled paneer with turmeric and veg', tag: 'High protein breakfast' },
      { name: 'Dal Khichdi', emoji: '🍚', desc: 'Lentils and rice, easy to digest', tag: 'Comfort + protein' },
      { name: 'Greek Yogurt Bowl', emoji: '🫐', desc: 'Yogurt, berries, seeds, nuts', tag: '5-min snack' },
      { name: 'Tofu Stir-fry', emoji: '🥘', desc: 'Tofu with colourful vegetables', tag: 'Plant-powered dinner' },
    ],
  },
  {
    id: 'fibre',
    title: 'Fibre',
    emoji: '🥦',
    color: '#2bab7c',
    defaultTarget: 25,
    unit: 'g',
    benefits: [
      'Slows sugar absorption, steadying blood glucose',
      'Feeds beneficial gut bacteria that support hormones',
      'Promotes regular digestion and reduces bloating',
      'Helps your body eliminate excess hormones',
    ],
    commonMistakes: [
      'Increasing fibre too quickly — go gradual to avoid bloating',
      'Not drinking enough water with high-fibre foods',
      'Confusing “whole grain” labels with actual fibre content',
    ],
    foods: [
      { name: 'Flaxseeds', emoji: '🟤', protein: 3, serving: '1 tbsp', veg: true, benefit: 'Lignans support hormone balance' },
      { name: 'Chia Seeds', emoji: '⚫', protein: 2, serving: '1 tbsp', veg: true, benefit: 'Omega-3 + fibre powerhouse' },
      { name: 'Oats', emoji: '🥣', protein: 5, serving: '50g', veg: true, benefit: 'Beta-glucan steadies blood sugar' },
      { name: 'Broccoli', emoji: '🥦', protein: 3, serving: '100g', veg: true, benefit: 'Cruciferous, supports liver detox' },
      { name: 'Avocado', emoji: '🥑', protein: 2, serving: '½ avocado', veg: true, benefit: 'Fibre + healthy fat combo' },
      { name: 'Berries', emoji: '🫐', protein: 1, serving: '100g', veg: true, benefit: 'High fibre, low sugar fruit' },
      { name: 'Whole Wheat', emoji: '🌾', protein: 4, serving: '1 roti', veg: true, benefit: 'Better than refined flour' },
      { name: 'Beans', emoji: '🫘', protein: 7, serving: '100g', veg: true, benefit: 'Double protein + fibre' },
    ],
    recipes: [
      { name: 'Overnight Oats', emoji: '🌙', desc: 'Oats, chia, milk, berries', tag: 'Prep-ahead breakfast' },
      { name: 'Flaxseed Smoothie', emoji: '🥤', desc: 'Spinach, berries, flax, yogurt', tag: 'Fibre + protein' },
      { name: 'Dal Khichdi', emoji: '🍚', desc: 'Whole grains, lentils, veg', tag: 'Gentle and filling' },
      { name: 'Tofu Stir-fry', emoji: '🥗', desc: 'Tofu, broccoli, beans, avocado', tag: 'Fibre-rich lunch' },
    ],
  },
  {
    id: 'fat',
    title: 'Healthy Fats',
    emoji: '🥑',
    color: '#a98dff',
    defaultTarget: 60,
    unit: 'g',
    benefits: [
      'Fats are building blocks for estrogen and progesterone',
      'Omega-3s reduce the inflammation driving PCOS',
      'Slow digestion, keeping energy steady',
      'Help absorb fat-soluble vitamins A, D, E, K',
    ],
    commonMistakes: [
      'Avoiding all fats — your hormones need them to function',
      'Overusing refined seed oils (sunflower, corn) — choose cold-pressed',
      'Thinking “low-fat” means healthy — often means more sugar',
    ],
    foods: [
      { name: 'Avocado', emoji: '🥑', protein: 2, serving: '½ avocado', veg: true, benefit: 'Monounsaturated, heart-healthy' },
      { name: 'Almonds', emoji: '🌰', protein: 6, serving: '30g', veg: true, benefit: 'Vitamin E and healthy fat' },
      { name: 'Walnuts', emoji: '🥜', protein: 4, serving: '30g', veg: true, benefit: 'Plant omega-3 ALA' },
      { name: 'Olive Oil', emoji: '🫒', protein: 0, serving: '1 tbsp', veg: true, benefit: 'Anti-inflammatory, use raw' },
      { name: 'Ghee', emoji: '🧈', protein: 0, serving: '1 tsp', veg: true, benefit: 'Traditional, butyrate for gut' },
      { name: 'Chia Seeds', emoji: '⚫', protein: 2, serving: '1 tbsp', veg: true, benefit: 'Omega-3 + fibre' },
      { name: 'Coconut', emoji: '🥥', protein: 1, serving: '20g', veg: true, benefit: 'MCTs for quick energy' },
      { name: 'Pumpkin Seeds', emoji: '🎃', protein: 5, serving: '30g', veg: true, benefit: 'Zinc for hormone health' },
    ],
    recipes: [
      { name: 'Avocado Toast', emoji: '🍞', desc: 'Whole-grain toast, avocado, seeds', tag: 'Healthy fat breakfast' },
      { name: 'Trail Mix', emoji: '🥜', desc: 'Almonds, walnuts, pumpkin seeds', tag: 'On-the-go snack' },
      { name: 'Rainbow Salad', emoji: '🥗', desc: 'Greens, olive oil, lemon, seeds', tag: 'Anti-inflammatory lunch' },
      { name: 'Chia Pudding', emoji: '🍮', desc: 'Chia, milk, vanilla, berries', tag: 'Omega-3 dessert' },
    ],
  },
  {
    id: 'carbs',
    title: 'Carbohydrates',
    emoji: '🌾',
    color: '#ffb388',
    defaultTarget: 200,
    unit: 'g',
    benefits: [
      'Your body’s preferred energy source — you need them',
      'Whole grains provide B vitamins for energy metabolism',
      'Complex carbs keep blood sugar steadier than refined ones',
      'Pairing carbs with protein slows their absorption',
    ],
    commonMistakes: [
      'Cutting carbs entirely — can disrupt your cycle further',
      'Choosing refined carbs (white rice, maida) that spike blood sugar',
      'Eating carbs alone — always pair with protein or fat',
    ],
    foods: [
      { name: 'Brown Rice', emoji: '🍚', protein: 3, serving: '100g cooked', veg: true, benefit: 'Lower GI than white rice' },
      { name: 'Sweet Potato', emoji: '🍠', protein: 2, serving: '1 medium', veg: true, benefit: 'Fibre-rich, vitamin A' },
      { name: 'Oats', emoji: '🥣', protein: 5, serving: '50g', veg: true, benefit: 'Beta-glucan for blood sugar' },
      { name: 'Quinoa', emoji: '🌾', protein: 4, serving: '100g cooked', veg: true, benefit: 'Complete protein grain' },
      { name: 'Whole Wheat Roti', emoji: '🫓', protein: 3, serving: '1 roti', veg: true, benefit: 'Fibre-rich staple' },
      { name: 'Lentils', emoji: '🥣', protein: 9, serving: '100g', veg: true, benefit: 'Carbs + protein together' },
      { name: 'Buckwheat', emoji: '🟫', protein: 3, serving: '50g', veg: true, benefit: 'Gluten-free, mineral-rich' },
      { name: 'Millets', emoji: '🌾', protein: 4, serving: '50g', veg: true, benefit: 'Traditional low-GI grain' },
    ],
    recipes: [
      { name: 'Vegetable Pulao', emoji: '🍚', desc: 'Brown rice, vegetables, ghee', tag: 'Balanced dinner' },
      { name: 'Overnight Oats', emoji: '🥣', desc: 'Oats, milk, cinnamon, nuts', tag: 'Slow-energy breakfast' },
      { name: 'Greek Yogurt Bowl', emoji: '🍠', desc: 'Sweet potato, dal, greens', tag: 'Nourishing lunch' },
      { name: 'Vegetable Pulao', emoji: '🥘', desc: 'Millet, veg, peanuts, curry leaves', tag: 'Traditional breakfast' },
    ],
  },
  {
    id: 'fruit_veg',
    title: 'Fruit & Vegetables',
    emoji: '🍎',
    color: '#4fc397',
    defaultTarget: 5,
    unit: 'servings',
    benefits: [
      'Antioxidants reduce the inflammation driving PCOS',
      'Cruciferous veg (broccoli, cauliflower) support liver detox',
      'Colourful varieties provide different phytonutrients',
      'High water and fibre content keeps you satisfied',
    ],
    commonMistakes: [
      'Sticking to only 1–2 vegetables — variety matters for nutrients',
      'Overcooking vegetables — lightly steam or roast to preserve vitamins',
      'Avoiding fruit due to sugar fear — whole fruit is fibre-rich and healthy',
    ],
    foods: [
      { name: 'Spinach', emoji: '🥬', protein: 3, serving: '100g', veg: true, benefit: 'Iron, folate, magnesium' },
      { name: 'Broccoli', emoji: '🥦', protein: 3, serving: '100g', veg: true, benefit: 'Cruciferous, DIM for hormones' },
      { name: 'Berries', emoji: '🫐', protein: 1, serving: '100g', veg: true, benefit: 'Highest antioxidant fruit' },
      { name: 'Tomato', emoji: '🍅', protein: 1, serving: '1 medium', veg: true, benefit: 'Lycopene, vitamin C' },
      { name: 'Carrot', emoji: '🥕', protein: 1, serving: '1 medium', veg: true, benefit: 'Beta-carotene, fibre' },
      { name: 'Apple', emoji: '🍎', protein: 0, serving: '1 medium', veg: true, benefit: 'Pectin fibre for gut' },
      { name: 'Bell Pepper', emoji: '🫑', protein: 1, serving: '100g', veg: true, benefit: 'More vitamin C than orange' },
      { name: 'Cucumber', emoji: '🥒', protein: 1, serving: '100g', veg: true, benefit: 'Hydrating, cooling, low-cal' },
    ],
    recipes: [
      { name: 'Rainbow Salad', emoji: '🥗', desc: 'Spinach, peppers, berries, seeds', tag: 'Antioxidant lunch' },
      { name: 'Tofu Stir-fry', emoji: '🥦', desc: 'Lightly steamed, lemon, olive oil', tag: 'Quick side' },
      { name: 'Flaxseed Smoothie', emoji: '🥤', desc: 'Berries, spinach, yogurt, flax', tag: '5-a-day drink' },
      { name: 'Tofu Stir-fry', emoji: '🥘', desc: 'Mixed veg, garlic, sesame', tag: 'Colourful dinner' },
    ],
  },
];

// ============ ACTIVITY (Chapter 14) ============
export interface WorkoutSuggestion {
  id: string;
  title: string;
  duration: string;
  level: 'gentle' | 'moderate' | 'energetic';
  desc: string;
  emoji: string;
  steps: string[];
}

export const WORKOUTS: WorkoutSuggestion[] = [
  {
    id: 'morning_walk',
    title: 'Morning walk',
    duration: '15–20 min',
    level: 'gentle',
    emoji: '🌅',
    desc: 'A gentle start that steadies blood sugar for the day.',
    steps: ['Step out after waking, ideally in sunlight', 'Walk at a comfortable, conversational pace', 'Breathe deeply and let your mind settle', 'Aim for 15–20 minutes'],
  },
  {
    id: 'post_meal_walk',
    title: 'Post-meal walk',
    duration: '10–15 min',
    level: 'gentle',
    emoji: '🚶‍♀️',
    desc: 'The single most effective habit for insulin sensitivity.',
    steps: ['Wait 5 minutes after eating', 'Walk at an easy pace for 10–15 minutes', 'No need to sweat — movement is the goal', 'Do this after your largest meal'],
  },
  {
    id: 'beginner_strength',
    title: 'Beginner strength',
    duration: '20 min',
    level: 'moderate',
    emoji: '💪',
    desc: 'Build muscle that improves metabolism and insulin response.',
    steps: ['10 bodyweight squats', '10 lunges (each leg)', '10 push-ups (knees okay)', '30-second plank', 'Rest 60s, repeat 2 rounds'],
  },
  {
    id: 'stretch_flow',
    title: 'Stretch & release',
    duration: '10 min',
    level: 'gentle',
    emoji: '🧘‍♀️',
    desc: 'Ease tension, especially helpful during your period or luteal phase.',
    steps: ['Neck rolls — 5 each direction', 'Cat-cow — 10 rounds', 'Child’s pose — 30s', 'Pigeon pose — 30s each side', 'Supine twist — 30s each side'],
  },
  {
    id: 'dance_break',
    title: 'Dance break',
    duration: '10 min',
    level: 'energetic',
    emoji: '💃',
    desc: 'Joyful movement that lifts mood and burns sugar.',
    steps: ['Put on your favourite song', 'Move freely — no choreography needed', 'Aim for 3 songs', 'Cool down with gentle stretching'],
  },
  {
    id: 'yoga_flow',
    title: 'Gentle yoga flow',
    duration: '15 min',
    level: 'moderate',
    emoji: '🕉️',
    desc: 'Movement and breath together — calms cortisol and builds strength.',
    steps: ['Sun salutation — 3 rounds', 'Warrior II — 30s each side', 'Tree pose — 30s each side', 'Bridge pose — 30s', 'Savasana — 2 minutes'],
  },
];

export interface ActivityTip {
  id: string;
  title: string;
  body: string;
  emoji: string;
}

export const ACTIVITY_TIPS: ActivityTip[] = [
  { id: 'a1', title: 'Why movement matters', emoji: '⚡', body: 'Exercise makes your cells more responsive to insulin — often within hours. It’s the most direct lifestyle tool for PCOS.' },
  { id: 'a2', title: 'Consistency over intensity', emoji: '🌸', body: 'A 15-minute walk every day beats one exhausting workout a week. Your body responds to regular, gentle signals.' },
  { id: 'a3', title: 'Strength is your friend', emoji: '💪', body: 'Muscle tissue burns glucose even at rest. Twice-weekly strength training meaningfully improves PCOS metabolic markers.' },
  { id: 'a4', title: 'Rest is productive', emoji: '🌙', body: 'Overtraining raises cortisol, which can disrupt your cycle. Rest days are when your body builds and repairs.' },
  { id: 'a5', title: 'Cycle-aware movement', emoji: '🌸', body: 'In your luteal phase, energy may dip. Choose gentle walks and yoga over high-intensity — your body knows best.' },
  { id: 'a6', title: 'Every step counts', emoji: '👣', body: 'You do not need a gym. Stairs, walking to the shop, dancing in your kitchen — it all adds up beautifully.' },
  { id: 'a7', title: 'Post-meal walks', emoji: '🚶', body: 'A 10-minute walk after meals can reduce blood sugar spikes by up to 30%. One of the simplest, most powerful habits for insulin resistance.' },
  { id: 'a8', title: 'Mix it up', emoji: '🔄', body: 'Your body adapts to the same routine. Alternate walking, strength, yoga, and dance through the week to challenge different muscles and stay motivated.' },
  { id: 'a9', title: 'Morning movement', emoji: '🌅', body: 'Exercising in the morning can improve insulin sensitivity throughout the day. Even a short walk makes a difference.' },
  { id: 'a10', title: 'Listen to your body', emoji: '💙', body: 'Some days you will feel energetic, others you will not. Honour both. Gentle movement on tired days is not weakness — it is wisdom.' },
];

export const EXERCISE_TYPES = [
  { id: 'walk', label: 'Walking', emoji: '🚶‍♀️' },
  { id: 'yoga', label: 'Yoga', emoji: '🧘‍♀️' },
  { id: 'strength', label: 'Strength', emoji: '💪' },
  { id: 'dance', label: 'Dance', emoji: '💃' },
  { id: 'cycle', label: 'Cycling', emoji: '🚴‍♀️' },
  { id: 'swim', label: 'Swimming', emoji: '🏊‍♀️' },
  { id: 'pilates', label: 'Pilates', emoji: '🤸‍♀️' },
  { id: 'jog', label: 'Jogging', emoji: '🏃‍♀️' },
];

// ============ SLEEP (Chapter 15) ============
export interface SleepCard {
  id: string;
  type: 'hygiene' | 'evening' | 'morning' | 'myth' | 'mistake';
  title: string;
  body: string;
  emoji: string;
}

export const SLEEP_CARDS: SleepCard[] = [
  { id: 's1', type: 'hygiene', title: 'Sleep Hygiene', emoji: '🌙', body: 'Keep your bedroom cool (18–20°C), dark, and quiet. Your brain associates these cues with deep sleep.' },
  { id: 's2', type: 'evening', title: 'Evening Tip', emoji: '🕯️', body: 'Dim lights an hour before bed. Bright light suppresses melatonin, the hormone that helps you fall asleep.' },
  { id: 's3', type: 'morning', title: 'Morning Habit', emoji: '🌅', body: 'Get sunlight within 30 minutes of waking. It sets your circadian rhythm, making it easier to fall asleep that night.' },
  { id: 's4', type: 'myth', title: 'Sleep Myth', emoji: '🚫', body: '“You can catch up on sleep on weekends.” Sleep debt doesn’t fully repay. Consistency matters more than weekend marathons.' },
  { id: 's5', type: 'mistake', title: 'Common Mistake', emoji: '📱', body: 'Scrolling in bed. The blue light and stimulation delay sleep onset by 30+ minutes. Try a book instead.' },
  { id: 's6', type: 'hygiene', title: 'Sleep Hygiene', emoji: '🛏️', body: 'Use your bed only for sleep. Working or watching TV in bed weakens the brain-sleep association.' },
  { id: 's7', type: 'evening', title: 'Evening Tip', emoji: '🫖', body: 'A cup of chamomile or ashwagandha tea can gently lower cortisol. Avoid caffeine after 2pm.' },
  { id: 's8', type: 'morning', title: 'Morning Habit', emoji: '💧', body: 'Drink water before coffee. Overnight you lose fluids — hydration first helps energy more than caffeine.' },
  { id: 's9', type: 'mistake', title: 'Common Mistake', emoji: '⏰', body: 'Hitting snooze. Each snooze starts a new sleep cycle you interrupt, leaving you groggier. Try getting up on the first alarm.' },
  { id: 's10', type: 'myth', title: 'Sleep Myth', emoji: '😴', body: '“Everyone needs 8 hours.” Some thrive on 7, others need 9. If you wake naturally and feel rested, that’s your number.' },
];

// ============ STRESS RELIEF TOOLS (Chapter 17) ============
export interface BreathingExercise {
  id: string;
  name: string;
  desc: string;
  pattern: string;
  duration: string;
  emoji: string;
  phases: { label: string; seconds: number; scale: number }[];
  instructions: string;
  benefits: string;
}

export const BREATHING_EXERCISES: BreathingExercise[] = [
  {
    id: 'box',
    name: 'Box Breathing',
    desc: 'Calm your nervous system with equal breaths',
    pattern: 'In 4 · Hold 4 · Out 4 · Hold 4',
    duration: '2 min',
    emoji: '🟦',
    phases: [
      { label: 'Breathe in', seconds: 4, scale: 1.4 },
      { label: 'Hold', seconds: 4, scale: 1.4 },
      { label: 'Breathe out', seconds: 4, scale: 0.6 },
      { label: 'Hold', seconds: 4, scale: 0.6 },
    ],
    instructions: 'Sit comfortably. Inhale for 4 counts, hold for 4, exhale for 4, then hold empty for 4. Repeat the box pattern. Used by Navy SEALs to stay calm under pressure.',
    benefits: 'Reduces stress, improves focus, and calms the autonomic nervous system by balancing oxygen and CO₂.',
  },
  {
    id: '478',
    name: '4-7-8 Breath',
    desc: 'Fall asleep faster with this relaxing pattern',
    pattern: 'In 4 · Hold 7 · Out 8',
    duration: '2 min',
    emoji: '🌙',
    phases: [
      { label: 'Breathe in', seconds: 4, scale: 1.4 },
      { label: 'Hold', seconds: 7, scale: 1.4 },
      { label: 'Breathe out', seconds: 8, scale: 0.5 },
    ],
    instructions: 'Place your tongue behind your upper teeth. Inhale through your nose for 4, hold for 7, exhale through your mouth for 8 with a soft whoosh sound. This is a natural tranquiliser.',
    benefits: 'Lowers heart rate, signals the parasympathetic nervous system to relax, and helps you fall asleep quickly.',
  },
  {
    id: 'belly',
    name: 'Belly Breathing',
    desc: 'Reduce anxiety with deep diaphragmatic breaths',
    pattern: 'In 5 · Out 5',
    duration: '3 min',
    emoji: '🫁',
    phases: [
      { label: 'Breathe in', seconds: 5, scale: 1.5 },
      { label: 'Breathe out', seconds: 5, scale: 0.5 },
    ],
    instructions: 'Place one hand on your chest and one on your belly. Breathe in slowly through your nose — your belly should rise while your chest stays still. Exhale gently and feel your belly fall.',
    benefits: 'Activates the diaphragm, lowers cortisol, and reduces anxiety by engaging the vagus nerve.',
  },
  {
    id: 'alternate',
    name: 'Alternate Nostril',
    desc: 'Balance both sides of your nervous system',
    pattern: 'Left in 4 · Right out 4 · Right in 4 · Left out 4',
    duration: '3 min',
    emoji: '🌀',
    phases: [
      { label: 'Left nostril in', seconds: 4, scale: 1.35 },
      { label: 'Right nostril out', seconds: 4, scale: 0.6 },
      { label: 'Right nostril in', seconds: 4, scale: 1.35 },
      { label: 'Left nostril out', seconds: 4, scale: 0.6 },
    ],
    instructions: 'Close your right nostril with your thumb and inhale through the left. Then close the left nostril with your ring finger, release the right, and exhale through the right. Inhale right, switch, exhale left. Continue alternating.',
    benefits: 'Balances the left and right hemispheres of the brain, calms the nervous system, and improves focus.',
  },
];

export interface MeditationItem {
  id: string;
  name: string;
  desc: string;
  duration: string;
  emoji: string;
  steps: string[];
}

export const MEDITATIONS: MeditationItem[] = [
  { id: 'body_scan', name: 'Body Scan', desc: 'Release tension from head to toe', duration: '10 min', emoji: '🧘‍♀️', steps: ['Find a comfortable position and close your eyes', 'Bring attention to the top of your head — notice any tension', 'Slowly move your awareness to your forehead, eyes, jaw', 'Relax your shoulders, arms, hands — let them go heavy', 'Notice your chest and belly — let each breath soften them', 'Move to your hips, legs, feet — feel them sinking into the floor', 'Rest here for a moment — your whole body at ease', 'When ready, gently open your eyes'] },
  { id: 'loving_kindness', name: 'Loving Kindness', desc: 'Cultivate warmth toward yourself', duration: '8 min', emoji: '💗', steps: ['Sit comfortably and place a hand on your heart', 'Breathe gently — feel the warmth under your hand', 'Silently say: May I be happy', 'May I be healthy', 'May I be safe', 'May I live with ease', 'Let each phrase settle like a warm blanket', 'Open your eyes when you feel ready'] },
  { id: 'breath_awareness', name: 'Breath Awareness', desc: 'Rest your attention on your breath', duration: '5 min', emoji: '🍃', steps: ['Sit with a straight but relaxed spine', 'Notice your natural breathing — do not change it', 'Feel the air entering your nostrils — cool and fresh', 'Feel the air leaving — warm and gentle', 'When your mind wanders, gently return to the breath', 'Each breath is an anchor in this present moment', 'Stay with the rhythm — in and out, in and out', 'Gently open your eyes'] },
  { id: 'sleep_meditation', name: 'Sleep Meditation', desc: 'Gently drift into rest', duration: '15 min', emoji: '🌙', steps: ['Lie down comfortably in bed', 'Let your body feel heavy and supported', 'Breathe slowly — in for 4, out for 6', 'Imagine a soft, warm light at your feet', 'Let it slowly rise — relaxing each part of you', 'The light reaches your chest — you feel safe', 'Your thoughts drift like clouds — no need to hold them', 'Let yourself drift toward sleep'] },
  { id: 'gratitude', name: 'Gratitude Meditation', desc: 'Cultivate appreciation for this day', duration: '5 min', emoji: '🙏', steps: ['Sit comfortably and close your eyes', 'Bring to mind one thing that went well today', 'Notice how your body feels when you think of it', 'Send a silent thank you to yourself for showing up', 'Think of one person who made your day better', 'Hold that gratitude in your heart for a moment', 'Gently open your eyes — carry this warmth with you'] },
];

export interface BedtimeRoutine {
  id: string;
  name: string;
  desc: string;
  duration: string;
  emoji: string;
  steps: string[];
}

export const BEDTIME_ROUTINES: BedtimeRoutine[] = [
  { id: 'relax_5', name: '5 Minute Relaxation', desc: 'Quick wind-down before sleep', duration: '5 min', emoji: '🌙', steps: ['Dim the lights and put away screens', 'Sit or lie comfortably', 'Take 5 deep belly breaths — in 5, out 5', 'Release tension from your jaw and shoulders', 'Set an intention: I deserve rest tonight'] },
  { id: 'winddown_10', name: '10 Minute Wind Down', desc: 'Release the day and prepare for sleep', duration: '10 min', emoji: '🌆', steps: ['Dim the lights and create a calm space', 'Do 3 rounds of 4-7-8 breathing', 'Gently stretch your neck and shoulders', 'Write down any lingering thoughts', 'Imagine placing them in a box for tomorrow', 'Lie down and feel your body soften into the bed'] },
  { id: 'sleep_breathing', name: 'Sleep Breathing', desc: 'Slow, rhythmic breathing for deep rest', duration: '8 min', emoji: '😴', steps: ['Lie in bed, eyes closed', 'Breathe in through your nose for 4 counts', 'Hold gently for 7 counts', 'Exhale through your mouth for 8 counts', 'Repeat this cycle 4 times', 'Let your breath return to natural rhythm', 'Feel yourself sinking deeper into rest'] },
  { id: 'body_scan_sleep', name: 'Body Scan Before Sleep', desc: 'Release every part of your body', duration: '12 min', emoji: '🛏️', steps: ['Lie comfortably in bed, eyes closed', 'Start at your toes — let them go completely limp', 'Move to your calves and thighs — feel them sink', 'Release your belly and lower back', 'Soften your chest — each breath grows slower', 'Let your arms and hands grow heavy', 'Relax your face, jaw, forehead completely', 'Your whole body is ready for sleep'] },
];

export interface StretchRoutine {
  id: string;
  name: string;
  desc: string;
  duration: string;
  emoji: string;
  steps: string[];
}

export const STRETCH_ROUTINES: StretchRoutine[] = [
  { id: 'neck', name: 'Neck & Shoulders', desc: 'Release where stress collects', duration: '5 min', emoji: '🧘‍♀️', steps: ['Sit tall, drop your right ear toward your right shoulder — hold 30s', 'Switch to the left side — hold 30s', 'Slow neck circles — 5 in each direction', 'Shrug shoulders up to ears, then release — repeat 10 times', 'Cross your right arm across your chest, gently pull — 30s', 'Switch arms — 30s each side', 'Clasp hands behind your back, lift slightly — open your chest — 30s'] },
  { id: 'full_body', name: 'Full Body Release', desc: 'Let go of tension everywhere', duration: '10 min', emoji: '🤸‍♀️', steps: ['Cat-cow: on hands and knees, alternate arching and rounding — 10 rounds', 'Thread the needle: reach one arm under and through, rest shoulder on floor — 30s each side', 'Downward dog: press hips up and back, pedal heels gently — 30s', 'Pigeon pose: bring one knee forward, stretch the opposite leg back — 30s each side', 'Seated forward fold: reach toward your toes, let your spine round — 45s', 'Supine twist: lie on back, drop knees to one side — 30s each side', 'Savasana: lie flat, arms by sides, eyes closed — 2 min'] },
  { id: 'evening', name: 'Evening Wind-Down', desc: 'Prepare your body for sleep', duration: '8 min', emoji: '🌙', steps: ["Child's pose: kneel, fold forward, arms stretched — 1 min", 'Supine twist: lie on back, knees drop to one side — 30s each side', 'Legs up the wall: lie on back, extend legs up a wall — 2 min', 'Reclined butterfly: soles of feet together, knees wide — 1 min', 'Deep breathing: in for 4, out for 6 — 2 min'] },
  { id: 'hip_stretch', name: 'Hip Stretch', desc: 'Release tension in your hips and lower back', duration: '6 min', emoji: '🦋', steps: ['Standing forward fold with soft knees — 30s', 'Low lunge: step one foot forward, drop back knee — 30s each side', 'Pigeon pose: bring knee forward, extend back leg — 45s each side', 'Butterfly stretch: sit, soles together, gently press knees down — 1 min', 'Happy baby: lie on back, hold feet, gently rock — 1 min'] },
  { id: 'forward_fold', name: 'Forward Fold', desc: 'Calm your nervous system and stretch your back', duration: '4 min', emoji: '🙏', steps: ['Stand with feet hip-width apart', 'Slowly fold forward, letting your head and arms hang', 'Let gravity pull you down — no forcing — hold 1 min', 'Slightly bend and straighten knees to release', 'Roll up slowly, stacking one vertebra at a time', 'Take 3 deep breaths standing tall'] },
  { id: 'cat_cow', name: 'Cat-Cow Flow', desc: 'Mobilise your spine and release back tension', duration: '3 min', emoji: '🐱', steps: ['Start on hands and knees, spine neutral', 'Inhale: drop belly, lift chest and tailbone (cow)', 'Exhale: round spine, tuck chin and tailbone (cat)', 'Flow between the two for 10 rounds', 'Return to neutral and rest in childs pose'] },
];

export interface GroundingExercise {
  id: string;
  name: string;
  desc: string;
  emoji: string;
}

export const GROUNDING_EXERCISES: GroundingExercise[] = [
  { id: '54321', name: '5-4-3-2-1 Senses', desc: 'Name 5 things you see, 4 you feel, 3 you hear, 2 you smell, 1 you taste', emoji: '👁️' },
  { id: 'butterfly', name: 'Butterfly Hug', desc: 'Cross arms, tap alternately on your shoulders — slow and rhythmic', emoji: '🦋' },
  { id: 'cold_water', name: 'Cold Water', desc: 'Splash cold water on your face to activate calming nerves', emoji: '💧' },
  { id: 'counting', name: 'Slow Counting', desc: 'Count slowly backward from 100 by 7s. Your mind can’t worry and do math', emoji: '🔢' },
];

// ============ WEIGHT EDUCATION (Weight module) ============
export interface WeightTip {
  id: string;
  title: string;
  body: string;
  emoji: string;
}

export const WEIGHT_TIPS: WeightTip[] = [
  { id: 'w1', title: 'Weekly tracking beats daily', emoji: '📅', body: 'Daily weigh-ins can be discouraging due to natural fluctuations. Weekly check-ins give you a clearer picture of your true trend.' },
  { id: 'w2', title: 'Why weight fluctuates', emoji: '🌊', body: 'Your weight can shift 1-2kg in a single day from water, food, hormones and bowel movements. This is completely normal and not fat gain.' },
  { id: 'w3', title: 'Water retention', emoji: '💧', body: 'Sodium, carbohydrates, stress and lack of sleep all cause water retention. If the scale jumps overnight, it is almost certainly water, not fat.' },
  { id: 'w4', title: 'PCOS and inflammation', emoji: '🔥', body: 'PCOS is linked to chronic low-grade inflammation, which can make weight management more challenging. Anti-inflammatory foods and regular movement help.' },
  { id: 'w5', title: 'Waist measurements matter', emoji: '📏', body: 'The scale does not tell the whole story. Measuring your waist captures fat loss that the scale may not show, especially when you are building muscle.' },
  { id: 'w6', title: 'Healthy expectations', emoji: '🌸', body: 'A safe, sustainable rate is 0.5-1kg per week. Slow progress is lasting progress. Your body is building healthier habits, not just losing weight.' },
  { id: 'w7', title: 'Muscle weighs more than fat', emoji: '💪', body: 'As you build muscle through strength training, the scale may not move much even as your body composition improves. How your clothes fit is a better gauge.' },
  { id: 'w8', title: 'Sleep and weight', emoji: '😴', body: 'Poor sleep disrupts hunger hormones, increasing cravings and reducing satiety. Prioritising 7-8 hours is one of the most effective weight management tools.' },
  { id: 'w9', title: 'Stress and cortisol', emoji: '🧘‍♀️', body: 'Chronic stress raises cortisol, which promotes belly fat storage. Managing stress through breathing, walks and sleep is as important as diet.' },
  { id: 'w10', title: 'Cycle and weight', emoji: '🌸', body: 'Weight often increases in the luteal phase due to water retention and hormone shifts. This is temporary and resolves after your period begins.' },
];

export const STRESS_QUOTES: string[] = [
  'You are not your thoughts. You are the observer of them.',
  'This feeling is temporary. You have survived every difficult day so far.',
  'Rest is not lazy. Rest is productive. Your body works hard.',
  'You don’t have to have it all figured out. Just take the next gentle step.',
  'Your worth is not measured by productivity. You are enough, exactly as you are.',
  'Breathe in calm, breathe out tension. This moment will pass.',
  'You are allowed to take up space. You are allowed to rest.',
  'One day at a time. One breath at a time. That’s all that’s asked of you.',
];

// ============ CYCLE EDUCATION (Chapter 16) ============
export interface CycleInsight {
  id: string;
  title: string;
  body: string;
  emoji: string;
}

export const CYCLE_INSIGHTS: CycleInsight[] = [
  { id: 'c1', title: 'Irregular cycles are common', emoji: '🌸', body: 'With PCOS, cycles may be longer or unpredictable. This is common and not your fault. Tracking helps you and your doctor understand your pattern.' },
  { id: 'c2', title: 'What affects cycle length', emoji: '🔍', body: 'Stress, weight changes, sleep, and insulin levels all influence your cycle. Small lifestyle shifts can gently regulate it over time.' },
  { id: 'c3', title: 'When to talk to a doctor', emoji: '🩺', body: 'If cycles are consistently shorter than 21 days, longer than 35 days, or you go 3+ months without one, consider speaking with your healthcare provider.' },
  { id: 'c4', title: 'Ovulation and PCOS', emoji: '🥚', body: 'PCOS can prevent regular ovulation. Tracking signs like cervical mucus and basal temperature can help you understand your body better.' },
  { id: 'c5', title: 'Cycle-aware living', emoji: '🔄', body: 'Your energy, cravings, and mood shift across your cycle. Adjusting movement and nutrition to match can make each phase easier.' },
  { id: 'c6', title: 'Be kind to yourself', emoji: '🌷', body: 'Your cycle is not a report card. Whether it is 25 days or 40, you are doing your best by paying attention to your body.' },
];

// ============ DAILY MOTIVATION (Chapter 21) ============
export interface DailyMotivation {
  id: string;
  type: 'motivation' | 'insight' | 'affirmation' | 'education';
  text: string;
  emoji: string;
}

export const DAILY_MOTIVATIONS: DailyMotivation[] = [
  { id: 'dm1', type: 'motivation', emoji: '🌸', text: 'You are not alone. Millions of women live healthy, vibrant lives with PCOS.' },
  { id: 'dm2', type: 'motivation', emoji: '✨', text: 'One healthy habit today is enough. Small steps create lasting change.' },
  { id: 'dm3', type: 'affirmation', emoji: '💗', text: 'Your body deserves kindness, not criticism.' },
  { id: 'dm4', type: 'motivation', emoji: '🌱', text: 'Progress beats perfection. You showed up, and that is everything.' },
  { id: 'dm5', type: 'insight', emoji: '💧', text: 'Every glass of water is an investment in your hormonal balance.' },
  { id: 'dm6', type: 'education', emoji: '🥚', text: 'Protein at breakfast reduces cravings for the rest of the day.' },
  { id: 'dm7', type: 'affirmation', emoji: '🌙', text: 'Rest is productive. Your body heals while you sleep.' },
  { id: 'dm8', type: 'motivation', emoji: '🌷', text: 'You are building something beautiful, one gentle day at a time.' },
  { id: 'dm9', type: 'insight', emoji: '🧘‍♀️', text: 'Five minutes of deep breathing lowers cortisol for hours.' },
  { id: 'dm10', type: 'education', emoji: '🥦', text: 'Fibre feeds the gut bacteria that help regulate your hormones.' },
  { id: 'dm11', type: 'affirmation', emoji: '🌺', text: 'You are enough, exactly as you are in this moment.' },
  { id: 'dm12', type: 'motivation', emoji: '☀️', text: 'Every new day is a fresh beginning. Start where you are.' },
  { id: 'dm13', type: 'insight', emoji: '🏃‍♀️', text: 'A 10-minute walk after meals improves insulin sensitivity.' },
  { id: 'dm14', type: 'education', emoji: '🌰', text: 'Healthy fats are building blocks for estrogen and progesterone.' },
  { id: 'dm15', type: 'affirmation', emoji: '🌻', text: 'Your worth is not measured by a number on a scale.' },
];
