// Ingredient map (B2): the shared ingredient IDs and name-to-ID lookup (unit u1), and the
// per-concern look-for and avoid lists with lookFor() and avoid() (unit u2).
//
// UNREVIEWED: the ID list, the synonym table and the LOOK_FOR and AVOID concern tables
// below were proposed from the team's files and have not been verified by the BA/HR/PM
// owners yet (FR8.1, BR3.1).
// Sources: ingredient_guide.json v2.0, ingredients.json and SPEC section 9.
//
// Pure module: the only import is ./catalogue.ts (the concern list); no I/O, no
// side effects at import (NFR1, BR4.1).

import { CONCERN_TYPES, type ConcernType } from './catalogue.ts';

// Canonical IDs of ingredient_guide.json v2.0 (FR1.1, BR1.1).
export const INGREDIENT_IDS = Object.freeze([
  'salicylic_acid',
  'benzoyl_peroxide',
  'adapalene',
  'azelaic_acid',
  'sulfur',
  'niacinamide',
  'vitamin_c',
  'alpha_arbutin',
  'tranexamic_acid',
  'kojic_acid',
  'licorice_extract',
  'hydroquinone',
  'glycolic_acid',
  'lactic_acid',
  'mandelic_acid',
  'retinol',
  'retinal',
  'bakuchiol',
  'peptides',
  'hyaluronic_acid',
  'glycerin',
  'ceramides',
  'urea',
  'squalane',
  'panthenol',
  'centella',
  'colloidal_oatmeal',
  'allantoin',
  'zinc_pca',
  'clay',
  'tea_tree_oil',
  'caffeine',
  'fragrance',
  'heavy_occlusives',
] as const);
export type IngredientId = (typeof INGREDIENT_IDS)[number];

const ID_SET: ReadonlySet<string> = new Set<string>(INGREDIENT_IDS);

/** True only for one of the 34 canonical IDs (case-sensitive). Never throws (FR1.3, BR1.3). */
export function isIngredientId(value: string): value is IngredientId {
  return typeof value === 'string' && ID_SET.has(value);
}

// Name -> ID pairs. Names are stored already normalised (lower-case a-z/0-9 words
// separated by single spaces) and each appears once (BR2.5, BR2.6). Names with no
// canonical concept (aqua, dimethicone, titanium dioxide, zinc oxide) stay out.
export const INGREDIENT_SYNONYMS: ReadonlyArray<readonly [string, IngredientId]> = [
  // Each ID's own spaced form (BR2.3) plus common and INCI names.
  ['salicylic acid', 'salicylic_acid'],
  ['bha', 'salicylic_acid'],
  ['beta hydroxy acid', 'salicylic_acid'],
  ['2 hydroxybenzoic acid', 'salicylic_acid'],
  ['benzoyl peroxide', 'benzoyl_peroxide'],
  ['bpo', 'benzoyl_peroxide'],
  ['adapalene', 'adapalene'],
  ['differin', 'adapalene'],
  ['azelaic acid', 'azelaic_acid'],
  ['sulfur', 'sulfur'],
  ['sulphur', 'sulfur'],
  ['niacinamide', 'niacinamide'],
  ['nicotinamide', 'niacinamide'],
  ['vitamin b3', 'niacinamide'],
  ['vitamin c', 'vitamin_c'],
  ['l ascorbic acid', 'vitamin_c'],
  ['ascorbic acid', 'vitamin_c'],
  ['ethyl ascorbic acid', 'vitamin_c'],
  ['3 o ethyl ascorbic acid', 'vitamin_c'],
  ['sodium ascorbyl phosphate', 'vitamin_c'],
  ['magnesium ascorbyl phosphate', 'vitamin_c'],
  ['ascorbyl glucoside', 'vitamin_c'],
  ['ascorbyl palmitate', 'vitamin_c'],
  ['tetrahexyldecyl ascorbate', 'vitamin_c'],
  ['alpha arbutin', 'alpha_arbutin'],
  ['arbutin', 'alpha_arbutin'],
  ['tranexamic acid', 'tranexamic_acid'],
  ['kojic acid', 'kojic_acid'],
  ['licorice extract', 'licorice_extract'],
  ['licorice root extract', 'licorice_extract'],
  ['liquorice extract', 'licorice_extract'],
  ['glycyrrhiza glabra root extract', 'licorice_extract'],
  ['glycyrrhiza glabra extract', 'licorice_extract'],
  ['glabridin', 'licorice_extract'],
  ['hydroquinone', 'hydroquinone'],
  ['glycolic acid', 'glycolic_acid'],
  ['lactic acid', 'lactic_acid'],
  ['mandelic acid', 'mandelic_acid'],
  ['retinol', 'retinol'],
  ['vitamin a', 'retinol'],
  ['retinal', 'retinal'],
  ['retinaldehyde', 'retinal'],
  ['bakuchiol', 'bakuchiol'],
  ['peptides', 'peptides'],
  ['peptide', 'peptides'],
  ['copper peptides', 'peptides'],
  ['palmitoyl tripeptide 1', 'peptides'],
  ['palmitoyl tetrapeptide 7', 'peptides'],
  ['matrixyl', 'peptides'],
  ['hyaluronic acid', 'hyaluronic_acid'],
  ['sodium hyaluronate', 'hyaluronic_acid'],
  ['hyaluronate', 'hyaluronic_acid'],
  ['glycerin', 'glycerin'],
  ['glycerine', 'glycerin'],
  ['glycerol', 'glycerin'],
  ['ceramides', 'ceramides'],
  ['ceramide', 'ceramides'],
  ['ceramide np', 'ceramides'],
  ['ceramide ap', 'ceramides'],
  ['ceramide eop', 'ceramides'],
  ['ceramide 3', 'ceramides'],
  ['urea', 'urea'],
  ['carbamide', 'urea'],
  ['squalane', 'squalane'],
  ['squalene', 'squalane'],
  ['panthenol', 'panthenol'],
  ['d panthenol', 'panthenol'],
  ['dl panthenol', 'panthenol'],
  ['provitamin b5', 'panthenol'],
  ['vitamin b5', 'panthenol'],
  ['centella', 'centella'],
  ['centella asiatica', 'centella'],
  ['centella asiatica extract', 'centella'],
  ['cica', 'centella'],
  ['cica extract', 'centella'],
  ['madecassoside', 'centella'],
  ['asiaticoside', 'centella'],
  ['colloidal oatmeal', 'colloidal_oatmeal'],
  ['avena sativa kernel flour', 'colloidal_oatmeal'],
  ['oat extract', 'colloidal_oatmeal'],
  ['allantoin', 'allantoin'],
  ['zinc pca', 'zinc_pca'],
  ['zinc salt of pyrrolidone carboxylic acid', 'zinc_pca'],
  ['clay', 'clay'],
  ['kaolin', 'clay'],
  ['kaolin clay', 'clay'],
  ['bentonite', 'clay'],
  ['bentonite clay', 'clay'],
  ['tea tree oil', 'tea_tree_oil'],
  ['tea tree', 'tea_tree_oil'],
  ['melaleuca alternifolia leaf oil', 'tea_tree_oil'],
  ['caffeine', 'caffeine'],
  ['fragrance', 'fragrance'],
  ['fragrance parfum', 'fragrance'],
  ['parfum', 'fragrance'],
  ['perfume', 'fragrance'],
  ['heavy fragrance', 'fragrance'],
  ['essential oils', 'fragrance'],
  ['essential oil', 'fragrance'],
  ['heavy occlusives', 'heavy_occlusives'],
  ['coconut oil', 'heavy_occlusives'],
  ['cocos nucifera oil', 'heavy_occlusives'],
  ['isopropyl myristate', 'heavy_occlusives'],
  ['mineral oil', 'heavy_occlusives'],
  ['paraffinum liquidum', 'heavy_occlusives'],
  ['heavy shea butter', 'heavy_occlusives'],
  ['petrolatum', 'heavy_occlusives'],
  ['petrolatum full face', 'heavy_occlusives'],
  ['petroleum jelly', 'heavy_occlusives'],
];

// Private table; a Map has no inherited keys, so "constructor" or "__proto__"
// cannot hit a property of Object.prototype (NFR1.4).
const SYNONYM_MAP: ReadonlyMap<string, IngredientId> = new Map(INGREDIENT_SYNONYMS);

/** Lower-case; every character outside a-z and 0-9 becomes a space; collapse and trim (BR2.1). */
function normalise(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

const OPENERS = '([{';
const CLOSERS = ')]}';

/**
 * Remove bracketed notes in one linear pass (BR2.2). A bracket that is never
 * matched is left in place as ordinary text. Nested notes are handled with a
 * difference array so the cost stays linear (NFR1.4).
 */
function stripNotes(raw: string): string {
  const stack: number[] = [];
  const delta = new Int32Array(raw.length + 1);
  for (let i = 0; i < raw.length; i += 1) {
    const ch = raw[i];
    if (OPENERS.includes(ch)) {
      stack.push(i);
    } else if (CLOSERS.includes(ch) && stack.length > 0) {
      const open = stack[stack.length - 1];
      if (OPENERS.indexOf(raw[open]) === CLOSERS.indexOf(ch)) {
        stack.pop();
        delta[open] += 1;
        delta[i + 1] -= 1;
      }
    }
  }
  let depth = 0;
  let out = '';
  for (let i = 0; i < raw.length; i += 1) {
    depth += delta[i];
    if (depth === 0) out += raw[i];
  }
  return out;
}

/**
 * Turn an ingredient name into an ID (FR7). Lookup order: whole normalised name,
 * then the name without bracketed notes, then a best-guess snake_case string
 * (a-z, 0-9, _ only; "" when nothing usable is left). The guess may not be
 * canonical, so callers check it with isIngredientId (FR7.5, BR2.4). Never throws.
 */
export function toIngredientId(name: string): string {
  const raw = typeof name === 'string' ? name : '';
  const whole = normalise(raw);
  if (whole === '') return '';
  const direct = SYNONYM_MAP.get(whole);
  if (direct !== undefined) return direct;
  const bare = normalise(stripNotes(raw));
  const viaBare = SYNONYM_MAP.get(bare);
  if (viaBare !== undefined) return viaBare;
  return bare.replace(/ /g, '_');
}

// Unreviewed marker (FR8.1, BR3.1): flip only after the BA/HR/PM owners verify the lists.
export const INGREDIENT_MAP_REVIEWED = false;
export const INGREDIENT_MAP_SOURCES: readonly string[] = [
  'ingredient_guide.json v2.0',
  'ingredients.json',
  'SPEC section 9',
];

// ---- Concern look-for and avoid tables (B2, unit u2) ----

/** A SPEC section 8 sensitivity flag passed to avoid() (FR6.1). */
export type SensitivityFlag = 'redness' | 'irritation' | 'none';

// Ingredients to look for per concern (FR3.1). Rows are alphabetical. adapalene and
// hydroquinone stay out: they are prescription-grade (FR3.2, BR2.2).
export const LOOK_FOR: Readonly<Record<ConcernType, readonly IngredientId[]>> = Object.freeze({
  acne: Object.freeze<IngredientId[]>([
    'azelaic_acid',
    'benzoyl_peroxide',
    'niacinamide',
    'salicylic_acid',
  ]),
  dark_spots: Object.freeze<IngredientId[]>([
    'alpha_arbutin',
    'niacinamide',
    'tranexamic_acid',
    'vitamin_c',
  ]),
  pigmentation: Object.freeze<IngredientId[]>([
    'alpha_arbutin',
    'azelaic_acid',
    'kojic_acid',
    'niacinamide',
    'tranexamic_acid',
    'vitamin_c',
  ]),
  enlarged_pores: Object.freeze<IngredientId[]>(['niacinamide', 'salicylic_acid', 'zinc_pca']),
  dryness: Object.freeze<IngredientId[]>(['ceramides', 'glycerin', 'hyaluronic_acid', 'squalane']),
  oiliness: Object.freeze<IngredientId[]>(['niacinamide', 'salicylic_acid', 'zinc_pca']),
  fine_lines: Object.freeze<IngredientId[]>(['peptides', 'retinol', 'vitamin_c']),
  redness: Object.freeze<IngredientId[]>(['azelaic_acid', 'centella', 'panthenol']),
  dark_circles: Object.freeze<IngredientId[]>(['caffeine', 'vitamin_c']),
});

// Ingredients to avoid per concern (FR4.1). Vague SPEC section 9 entries are resolved
// to IDs (FR4.2, BR3.2): "heavy oils" is heavy_occlusives; "strong acids and retinoids"
// for redness is glycolic_acid, lactic_acid, retinol and retinal.
export const AVOID: Readonly<Record<ConcernType, readonly IngredientId[]>> = Object.freeze({
  acne: Object.freeze<IngredientId[]>(['fragrance', 'heavy_occlusives']),
  dark_spots: Object.freeze<IngredientId[]>(['fragrance']),
  pigmentation: Object.freeze<IngredientId[]>(['fragrance']),
  enlarged_pores: Object.freeze<IngredientId[]>(['heavy_occlusives']),
  dryness: Object.freeze<IngredientId[]>([
    'benzoyl_peroxide',
    'clay',
    'glycolic_acid',
    'retinal',
    'retinol',
    'salicylic_acid',
    'sulfur',
  ]),
  oiliness: Object.freeze<IngredientId[]>(['heavy_occlusives']),
  fine_lines: Object.freeze<IngredientId[]>([]),
  redness: Object.freeze<IngredientId[]>([
    'adapalene',
    'benzoyl_peroxide',
    'fragrance',
    'glycolic_acid',
    'hydroquinone',
    'kojic_acid',
    'lactic_acid',
    'retinal',
    'retinol',
    'tea_tree_oil',
    'vitamin_c',
  ]),
  dark_circles: Object.freeze<IngredientId[]>([]),
});

// Private Sets: a Set has no inherited keys, so "constructor" or "__proto__" can
// never match a name or reach a property of Object.prototype (NFR1.4).
const KNOWN_CONCERNS: ReadonlySet<string> = new Set<string>(CONCERN_TYPES);
const KNOWN_FLAGS: ReadonlySet<string> = new Set<string>(['redness', 'irritation', 'none']);

/** Code-unit order, independent of locale (BR6.1). */
function byCodeUnit(a: string, b: string): number {
  if (a < b) return -1;
  return a > b ? 1 : 0;
}

/** Keep only the known names of an untrusted argument; a non-array gives [] (BR6.2, NFR1.3). */
function cleanNames(value: unknown, known: ReadonlySet<string>): string[] {
  if (!Array.isArray(value)) return [];
  const out: string[] = [];
  for (const item of value as unknown[]) {
    if (typeof item === 'string' && known.has(item)) out.push(item);
  }
  return out;
}

function unionOfRows(
  table: Readonly<Record<ConcernType, readonly IngredientId[]>>,
  concerns: string[],
): Set<IngredientId> {
  const out = new Set<IngredientId>();
  for (const concern of concerns) {
    for (const id of table[concern as ConcernType]) out.add(id);
  }
  return out;
}

/**
 * Ingredients to look for: the union of the concerns' look-for rows minus the union
 * of their avoid rows, sorted and de-duplicated in a fresh array (FR5, BR4.1, BR6).
 * Unknown input is dropped; never throws.
 */
export function lookFor(concerns: readonly ConcernType[]): IngredientId[] {
  const cleaned = cleanNames(concerns, KNOWN_CONCERNS);
  const avoided = unionOfRows(AVOID, cleaned);
  return [...unionOfRows(LOOK_FOR, cleaned)].filter((id) => !avoided.has(id)).sort(byCodeUnit);
}

/**
 * Ingredients to avoid: the union of the concerns' avoid rows, plus fragrance when a
 * flag is redness or irritation; sorted and de-duplicated in a fresh array (FR6, BR5,
 * BR6). Unknown input is dropped; never throws.
 */
export function avoid(
  concerns: readonly ConcernType[],
  sensitivityFlags: readonly SensitivityFlag[],
): IngredientId[] {
  const out = unionOfRows(AVOID, cleanNames(concerns, KNOWN_CONCERNS));
  const flags = cleanNames(sensitivityFlags, KNOWN_FLAGS);
  if (flags.includes('redness') || flags.includes('irritation')) out.add('fragrance');
  return [...out].sort(byCodeUnit);
}
