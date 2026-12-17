// What the user changes on the report page before the analysis goes to product matching:
// a different skin type, concerns they say are wrong, and ingredients they are allergic to.
// Pure module: no React or Next imports, no I/O. The SPEC section 8 contract is not changed:
// the edits are a separate object and applyEdits() returns a copy of the analysis.

import { SKIN_TYPES, type SkinType } from './catalogue.ts';

export const EDITS_KEY = 'df_edits';

/** Ingredients a user can flag (a closed list). Each id is what toIngredientId() gives for the catalogue names. */
export const ALLERGENS = [
  { id: 'fragrance', label: 'Fragrance / perfume' },
  { id: 'salicylic_acid', label: 'Salicylic acid' },
  { id: 'benzoyl_peroxide', label: 'Benzoyl peroxide' },
  { id: 'retinol', label: 'Retinol' },
  { id: 'vitamin_c', label: 'Vitamin C' },
  { id: 'niacinamide', label: 'Niacinamide' },
  { id: 'azelaic_acid', label: 'Azelaic acid' },
  { id: 'kojic_acid', label: 'Kojic acid' },
  { id: 'alpha_arbutin', label: 'Alpha arbutin' },
  { id: 'tea_tree_oil', label: 'Tea tree oil' },
  { id: 'colloidal_oatmeal', label: 'Oat' },
  { id: 'shea_butter', label: 'Shea butter' },
  { id: 'chamomile_extract', label: 'Chamomile' },
  { id: 'avobenzone', label: 'Avobenzone (sunscreen filter)' },
  { id: 'zinc_oxide', label: 'Zinc oxide' },
] as const;

export type AllergenId = (typeof ALLERGENS)[number]['id'];

export interface UserEdits {
  /** A skin type the user chose instead of the one found; absent keeps the found one. */
  skin_type?: SkinType;
  /** Concern types the user says are wrong; they are dropped before matching. */
  removed_concerns: string[];
  allergies: AllergenId[];
}

const MAX_REMOVED_CONCERNS = 20;

/** Keeps only known allergen ids, once each, in list order. Never throws. */
export function cleanAllergies(value: unknown): AllergenId[] {
  if (!Array.isArray(value)) return [];
  const wanted = new Set<unknown>(value);
  return ALLERGENS.map((a) => a.id).filter((id) => wanted.has(id));
}

/** Reads the saved edits from sessionStorage text. Anything unreadable gives no edits. */
export function readEdits(raw: string | null): UserEdits {
  const none: UserEdits = { removed_concerns: [], allergies: [] };
  if (!raw) return none;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return none;
    const o = parsed as Record<string, unknown>;
    const edits: UserEdits = {
      removed_concerns: Array.isArray(o.removed_concerns)
        ? o.removed_concerns.filter((c): c is string => typeof c === 'string').slice(0, MAX_REMOVED_CONCERNS)
        : [],
      allergies: cleanAllergies(o.allergies),
    };
    if (typeof o.skin_type === 'string' && (SKIN_TYPES as readonly string[]).includes(o.skin_type)) {
      edits.skin_type = o.skin_type as SkinType;
    }
    return edits;
  } catch {
    return none;
  }
}

/** True when the edits change anything. */
export function hasEdits(edits: UserEdits): boolean {
  return (
    edits.skin_type !== undefined || edits.removed_concerns.length > 0 || edits.allergies.length > 0
  );
}

/** A copy of the analysis with the user's skin type and concern removals applied. */
export function applyEdits<T extends { skin_type: string; concerns: { type: string }[] }>(
  analysis: T,
  edits: UserEdits,
): T {
  const removed = new Set(edits.removed_concerns);
  return {
    ...analysis,
    skin_type: edits.skin_type ?? analysis.skin_type,
    concerns: analysis.concerns.filter((c) => !removed.has(c.type)),
  };
}
