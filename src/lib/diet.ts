import type { Diet, EggPref, Profile } from './types';
import { getRecipeDetail } from './moduleData';

// Dietary preference controls what food content is shown anywhere in Bloom.
// vegetarian/vegan -> no meat/fish; non_vegetarian -> veg + non-veg.
// Egg preference is separate and asked for every user: 'no' removes all egg items.

export interface DietPrefs {
  diet: Diet;
  eatsEggs: boolean;
}

export function dietPrefsFor(profile: Profile | null | undefined): DietPrefs {
  return {
    diet: profile?.diet ?? 'vegetarian',
    eatsEggs: profile?.eats_eggs === 'yes',
  };
}

// Can a user with these prefs see an item with these flags?
// isNonVeg: contains meat/fish. hasEgg: contains egg.
export function dietAllows(prefs: DietPrefs, isNonVeg: boolean, hasEgg = false): boolean {
  if (isNonVeg && prefs.diet !== 'non_vegetarian') return false;
  if (hasEgg && !prefs.eatsEggs) return false;
  return true;
}

export const DIET_LABELS: Record<Diet, string> = {
  vegetarian: 'Vegetarian',
  non_vegetarian: 'Non-vegetarian',
  vegan: 'Vegan',
};

export const EGG_LABELS: Record<EggPref, string> = {
  yes: 'Yes, I eat eggs',
  no: 'No eggs',
};

// Filter for food items ({ veg, vegan?, egg? }).
// - meat/fish (veg: false, no egg flag) only for non_vegetarian
// - egg items only when eatsEggs (never for vegan)
// - vegan additionally excludes dairy (vegan === false)
export function foodAllowed(prefs: DietPrefs, f: { veg?: boolean; vegan?: boolean; egg?: boolean }): boolean {
  if (f.egg) return prefs.eatsEggs && prefs.diet !== 'vegan';
  if (prefs.diet !== 'non_vegetarian' && f.veg === false) return false;
  if (prefs.diet === 'vegan' && f.vegan === false) return false;
  return true;
}

// A recipe is allowed when its detail exists and its ingredients respect prefs.
// Recipes without a recorded detail are treated as vegetarian, egg-free.
export function recipeAllowed(prefs: DietPrefs, name: string): boolean {
  const d = getRecipeDetail(name);
  if (!d) return true;
  return dietAllows(prefs, !d.veg, d.egg);
}
