// Matching functions (B3): candidates(), score() and pickByStep(), SPEC section 10 steps
// 3 to 5. Pure module: imports only ./catalogue.ts and ./ingredientMap.ts; no I/O, no
// side effects at import, no argument or catalogue is ever changed (NFR1, NFR2).

import {
  CONCERN_TYPES,
  PRICE_TIERS,
  PRODUCT_STEPS,
  type CatalogueProduct,
  type ConcernType,
  type PriceTier,
  type SkinType,
} from './catalogue.ts';
import { avoid, lookFor, toIngredientId, type SensitivityFlag } from './ingredientMap.ts';

// Minimal local mirror of the SPEC section 8 analysis; replaced by A1's lib/contract.ts
// types once those are merged (FR4.1). `type` is a plain string so that an unknown
// concern can be passed in and ignored.
export type Severity = 'mild' | 'moderate' | 'severe';

export interface AnalysisInput {
  skin_type: SkinType;
  concerns: ReadonlyArray<{ type: string; severity: Severity }>;
  sensitivity_flags: readonly SensitivityFlag[];
}

/** A picked product with the budget flag (FR3.6). */
export type PickedProduct = CatalogueProduct & { outside_budget: boolean };

// Severity weights (FR2.1).
const SEVERITY_WEIGHT: Record<Severity, number> = { mild: 1, moderate: 2, severe: 3 };

const KNOWN_CONCERNS: ReadonlySet<string> = new Set<string>(CONCERN_TYPES);
const KNOWN_TIERS: ReadonlySet<string> = new Set<string>(PRICE_TIERS);

/** Weight of a severity, or 0 for an unknown value. A Map-free lookup that ignores inherited keys. */
function weightOf(severity: unknown): number {
  return typeof severity === 'string' && Object.hasOwn(SEVERITY_WEIGHT, severity)
    ? SEVERITY_WEIGHT[severity as Severity]
    : 0;
}

/**
 * The analysis concerns that are usable: unknown types and unknown severities are dropped,
 * and a repeated concern is kept once at its higher severity (FR2.3). Never throws.
 */
function safeConcerns(analysis: AnalysisInput): Map<ConcernType, number> {
  const out = new Map<ConcernType, number>();
  const concerns: unknown = analysis?.concerns;
  if (!Array.isArray(concerns)) return out;
  for (const item of concerns as unknown[]) {
    const type = (item as { type?: unknown } | null)?.type;
    const weight = weightOf((item as { severity?: unknown } | null)?.severity);
    if (typeof type !== 'string' || !KNOWN_CONCERNS.has(type) || weight === 0) continue;
    const known = type as ConcernType;
    out.set(known, Math.max(out.get(known) ?? 0, weight));
  }
  return out;
}

function flagsOf(analysis: AnalysisInput): readonly SensitivityFlag[] {
  const flags: unknown = analysis?.sensitivity_flags;
  return Array.isArray(flags) ? (flags as SensitivityFlag[]) : [];
}

/**
 * Products that suit the user's skin type, contain nothing to avoid and (when a tier is
 * given) sit in that tier, in catalogue order (FR1). Ingredient names go through
 * toIngredientId, never a raw string compare (FR1.3). A returned product is the same
 * object as in the catalogue; the catalogue is not changed.
 */
export function candidates(
  analysis: AnalysisInput,
  catalogue: readonly CatalogueProduct[],
  budgetTier?: PriceTier,
  allergies: readonly string[] = [],
): CatalogueProduct[] {
  // `allergies` are ingredient ids the user flagged; they are avoided like any other (US-6 AC4).
  const avoided: ReadonlySet<string> = new Set<string>([
    ...avoid([...safeConcerns(analysis).keys()], flagsOf(analysis)),
    ...allergies,
  ]);
  const noFragrance = avoided.has('fragrance');
  const out: CatalogueProduct[] = [];
  for (const product of catalogue) {
    // FR1.2
    if (!product.skin_types.includes(analysis?.skin_type)) continue;
    // FR1.5
    if (budgetTier !== undefined && product.tier !== budgetTier) continue;
    // FR1.4: names alone never say "fragrance" in the catalogue, so use the flag too (R-01).
    if (noFragrance && product.fragrance_free === false) continue;
    // FR1.3
    if (product.all_ingredients.some((name) => avoided.has(toIngredientId(name)))) continue;
    out.push(product);
  }
  return out;
}

/**
 * Score of a product for an analysis: 3 x severity weight per concern the product
 * targets (FR2.1, FR2.3) plus 1 per distinct key ingredient on the look-for list (FR2.2).
 * A whole number, 0 or more.
 */
export function score(product: CatalogueProduct, analysis: AnalysisInput): number {
  const concerns = safeConcerns(analysis);
  return scoreWith(product, concerns, new Set<string>(lookFor([...concerns.keys()])));
}

function scoreWith(
  product: CatalogueProduct,
  concerns: ReadonlyMap<ConcernType, number>,
  wanted: ReadonlySet<string>,
): number {
  let total = 0;
  for (const target of new Set(product.targets)) total += 3 * (concerns.get(target) ?? 0);
  const hits = new Set<string>();
  for (const name of product.key_ingredients) {
    const id = toIngredientId(name);
    if (wanted.has(id)) hits.add(id);
  }
  return total + hits.size;
}

/** Code-unit order, independent of locale. */
function byCodeUnit(a: string, b: string): number {
  if (a < b) return -1;
  return a > b ? 1 : 0;
}

/**
 * One pick per routine step, in PRODUCT_STEPS order (FR3.1): one cleanser, moisturiser
 * and sunscreen, and one or two treatments. Rank: score high to low, then price low to
 * high, then id (FR3.2).
 *
 * `candidates` must have passed the safety rules (FR1.2 to FR1.4) but should NOT be
 * filtered by tier, i.e. `candidates(analysis, catalogue)` with no tier: with
 * `options.budgetTier` this function prefers products of that tier and takes other tiers
 * only for a step that has none in it, flagging them `outside_budget` (FR3.5, FR3.6).
 * Already tier-filtered input therefore gets no relaxing. Safety rules are never relaxed
 * here: a step with no candidate is left out.
 */
export function pickByStep(
  candidates: readonly CatalogueProduct[],
  analysis: AnalysisInput,
  options?: { budgetTier?: PriceTier },
): PickedProduct[] {
  const requested = options?.budgetTier;
  const tier =
    typeof requested === 'string' && KNOWN_TIERS.has(requested) ? requested : undefined;
  const concerns = safeConcerns(analysis);
  const wanted = new Set<string>(lookFor([...concerns.keys()]));
  const scores = new Map<CatalogueProduct, number>();
  for (const product of candidates) scores.set(product, scoreWith(product, concerns, wanted));
  const rank = (a: CatalogueProduct, b: CatalogueProduct): number =>
    (scores.get(b) ?? 0) - (scores.get(a) ?? 0) ||
    a.price_inr - b.price_inr ||
    byCodeUnit(a.id, b.id);

  const out: PickedProduct[] = [];
  for (const step of PRODUCT_STEPS) {
    const ofStep = candidates.filter((p) => p.step === step);
    const inTier = tier === undefined ? ofStep : ofStep.filter((p) => p.tier === tier);
    const ranked = [...(inTier.length > 0 ? inTier : ofStep)].sort(rank);
    if (ranked.length === 0) continue;

    const chosen = [ranked[0]];
    if (step === 'treatment' && ranked.length > 1 && concerns.size >= 2) {
      // FR3.3: the second treatment must cover a concern the top one does not.
      const top = new Set<string>(ranked[0].targets);
      if (ranked[1].targets.some((t) => concerns.has(t) && !top.has(t))) chosen.push(ranked[1]);
    }
    for (const product of chosen) {
      out.push({ ...product, outside_budget: tier !== undefined && product.tier !== tier });
    }
  }
  return out;
}
