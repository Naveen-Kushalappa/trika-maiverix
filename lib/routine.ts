// AM/PM routine (US-7): morning and night steps built only from the recommended products.
// Deterministic rules, no AI: which ingredient belongs to which time of day is a safety
// question, so it is decided by code and covered by tests. Pure module, no React or Next imports.

import { PRODUCT_STEPS, type ProductStep } from './catalogue.ts';
import { toIngredientId } from './ingredientMap.ts';

export interface RoutineProduct {
  id: string;
  name: string;
  brand: string;
  step: ProductStep;
  key_ingredients: string[];
  all_ingredients: string[];
}

export interface RoutineStep {
  step: ProductStep;
  productId: string;
  name: string;
  brand: string;
  how: string;
}

export interface Routine {
  am: RoutineStep[];
  pm: RoutineStep[];
  notes: string[];
}

/** Used at night only: they make skin more sun-sensitive or are inactivated or unstable in daylight. */
const NIGHT_ONLY = new Set(['retinol', 'retinal', 'adapalene', 'glycolic_acid', 'lactic_acid', 'mandelic_acid', 'hydroquinone', 'benzoyl_peroxide']);
/** Used in the morning only: antioxidant protection under sunscreen. */
const MORNING_ONLY = new Set(['vitamin_c']);
const RETINOIDS = new Set(['retinol', 'retinal', 'adapalene']);
const ACIDS = new Set(['glycolic_acid', 'lactic_acid', 'mandelic_acid', 'salicylic_acid']);

const HOW: Record<ProductStep, { am: string; pm: string }> = {
  cleanser: {
    am: 'Wash with lukewarm water for 30 to 60 seconds, then pat dry.',
    pm: 'Wash for 30 to 60 seconds to remove sunscreen, oil and dirt, then pat dry.',
  },
  treatment: {
    am: 'Apply a thin layer on clean, dry skin before moisturiser.',
    pm: 'Apply a thin layer on clean, dry skin before moisturiser. Start every second night if your skin is new to it.',
  },
  moisturiser: {
    am: 'Apply after your treatment to lock in moisture.',
    pm: 'Apply after your treatment to support your skin overnight.',
  },
  sunscreen: {
    am: 'Apply generously as the last step, about two finger-lengths for face and neck. Reapply every 2 to 3 hours in the sun.',
    pm: '',
  },
};

function ids(product: RoutineProduct): Set<string> {
  return new Set([...product.key_ingredients, ...product.all_ingredients].map(toIngredientId));
}

function has(set: Set<string>, group: ReadonlySet<string>): boolean {
  for (const id of set) if (group.has(id)) return true;
  return false;
}

function entry(product: RoutineProduct, when: 'am' | 'pm'): RoutineStep {
  return {
    step: product.step,
    productId: product.id,
    name: product.name,
    brand: product.brand,
    how: HOW[product.step][when],
  };
}

/** Builds the AM and PM routine from the recommended products. Never throws; empty input gives an empty routine. */
export function buildRoutine(products: readonly RoutineProduct[]): Routine {
  const am: RoutineStep[] = [];
  const pm: RoutineStep[] = [];
  const notes: string[] = [];
  const nightActives: RoutineProduct[] = [];
  let usesRetinoid = false;

  for (const step of PRODUCT_STEPS) {
    for (const product of products.filter((p) => p.step === step)) {
      const set = ids(product);
      if (step === 'sunscreen') {
        am.push(entry(product, 'am')); // sunscreen is a morning step only
      } else if (step !== 'treatment') {
        am.push(entry(product, 'am'));
        pm.push(entry(product, 'pm'));
      } else if (has(set, NIGHT_ONLY)) {
        pm.push(entry(product, 'pm'));
        nightActives.push(product);
        if (has(set, RETINOIDS)) usesRetinoid = true;
      } else if (has(set, MORNING_ONLY)) {
        am.push(entry(product, 'am'));
      } else {
        am.push(entry(product, 'am'));
        pm.push(entry(product, 'pm'));
      }
    }
  }

  if (usesRetinoid) {
    notes.push('A retinoid makes skin more sensitive to the sun, so wear the sunscreen every morning.');
  }
  const acidNight = nightActives.filter((p) => has(ids(p), ACIDS));
  const retinoidNight = nightActives.filter((p) => has(ids(p), RETINOIDS));
  if (retinoidNight.length > 0 && acidNight.length > 0) {
    notes.push('Your night treatments include a retinoid and an exfoliating acid. Use them on different nights, not together.');
  }
  if (!am.some((s) => s.step === 'sunscreen') && products.length > 0) {
    notes.push('No sunscreen was picked; add one before using this routine in the day.');
  }
  notes.push('Introduce one new product at a time and stop using it if your skin stings or turns red. This is cosmetic guidance, not medical advice.');

  return { am, pm, notes };
}
