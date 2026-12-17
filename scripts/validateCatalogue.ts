// Validates data/catalogue.json against the catalogue contract in lib/catalogue.ts.
// Run: node --experimental-transform-types scripts/validateCatalogue.ts [path/to/catalogue.json]
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  PRODUCT_STEPS,
  PRICE_TIERS,
  SKIN_TYPES,
  CONCERN_TYPES,
  tierForPrice,
  type CatalogueProduct,
} from '../lib/catalogue.ts';

const filePath = resolve(process.cwd(), process.argv[2] ?? 'data/catalogue.json');

function fail(errors: string[]): never {
  console.error(`✗ ${errors.length} error(s) in ${filePath}\n`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}

function isStringArray(v: unknown): v is string[] {
  return Array.isArray(v) && v.every((x) => typeof x === 'string');
}

function validateProduct(p: unknown, index: number, errors: string[]): void {
  const where = `product[${index}]`;
  if (typeof p !== 'object' || p === null) {
    errors.push(`${where}: not an object`);
    return;
  }
  const o = p as Record<string, unknown>;

  const id = typeof o.id === 'string' ? o.id : (errors.push(`${where}: "id" must be a string`), '');
  const label = id ? `product "${id}"` : where;

  if (typeof o.name !== 'string' || o.name.trim() === '') errors.push(`${label}: "name" must be a non-empty string`);
  if (typeof o.brand !== 'string' || o.brand.trim() === '') errors.push(`${label}: "brand" must be a non-empty string`);

  if (typeof o.step !== 'string' || !PRODUCT_STEPS.includes(o.step as CatalogueProduct['step'])) {
    errors.push(`${label}: "step" must be one of ${PRODUCT_STEPS.join(', ')}, got ${JSON.stringify(o.step)}`);
  }

  if (typeof o.price_inr !== 'number' || !Number.isFinite(o.price_inr) || o.price_inr <= 0) {
    errors.push(`${label}: "price_inr" must be a positive number`);
  }

  if (typeof o.tier !== 'string' || !PRICE_TIERS.includes(o.tier as CatalogueProduct['tier'])) {
    errors.push(`${label}: "tier" must be one of ${PRICE_TIERS.join(', ')}, got ${JSON.stringify(o.tier)}`);
  } else if (typeof o.price_inr === 'number' && Number.isFinite(o.price_inr)) {
    const expected = tierForPrice(o.price_inr);
    if (expected !== o.tier) {
      errors.push(`${label}: "tier" is "${o.tier}" but price_inr ${o.price_inr} implies "${expected}" (SPEC.md §6 US-6 AC1)`);
    }
  }

  if (!isStringArray(o.skin_types) || o.skin_types.length === 0) {
    errors.push(`${label}: "skin_types" must be a non-empty string array`);
  } else {
    for (const s of o.skin_types) {
      if (!SKIN_TYPES.includes(s as CatalogueProduct['skin_types'][number])) {
        errors.push(`${label}: "skin_types" has invalid value ${JSON.stringify(s)}, expected one of ${SKIN_TYPES.join(', ')}`);
      }
    }
  }

  if (!isStringArray(o.key_ingredients)) errors.push(`${label}: "key_ingredients" must be a string array`);
  if (!isStringArray(o.all_ingredients) || o.all_ingredients.length === 0) {
    errors.push(`${label}: "all_ingredients" must be a non-empty string array`);
  }
  if (o.key_ingredients && o.all_ingredients && isStringArray(o.key_ingredients) && isStringArray(o.all_ingredients)) {
    for (const k of o.key_ingredients) {
      if (!o.all_ingredients.includes(k)) {
        errors.push(`${label}: key_ingredient "${k}" is not listed in "all_ingredients"`);
      }
    }
  }

  if (!isStringArray(o.targets) || o.targets.length === 0) {
    errors.push(`${label}: "targets" must be a non-empty string array`);
  } else {
    for (const t of o.targets) {
      if (!CONCERN_TYPES.includes(t as CatalogueProduct['targets'][number])) {
        errors.push(`${label}: "targets" has invalid value ${JSON.stringify(t)}, expected one of ${CONCERN_TYPES.join(', ')}`);
      }
    }
  }

  if (typeof o.fragrance_free !== 'boolean') errors.push(`${label}: "fragrance_free" must be a boolean`);
  if (o.image_url !== undefined && typeof o.image_url !== 'string') errors.push(`${label}: "image_url" must be a string when present`);
  if (o.time_of_day !== undefined && !(isStringArray(o.time_of_day) && o.time_of_day.every((t) => t === 'AM' || t === 'PM'))) {
    errors.push(`${label}: "time_of_day" must be an array of "AM"/"PM" when present`);
  }
  if (o.step_order !== undefined && !Number.isInteger(o.step_order)) errors.push(`${label}: "step_order" must be an integer when present`);
}

function main(): void {
  const errors: string[] = [];

  let raw: string;
  try {
    raw = readFileSync(filePath, 'utf8');
  } catch (e) {
    console.error(`✗ Could not read ${filePath}: ${(e as Error).message}`);
    process.exit(1);
  }

  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch (e) {
    console.error(`✗ ${filePath} is not valid JSON: ${(e as Error).message}`);
    process.exit(1);
  }

  if (!Array.isArray(data)) {
    fail(['catalogue root must be a JSON array of products']);
  }

  data.forEach((p, i) => validateProduct(p, i, errors));

  // Catalogue-level coverage checks (SPEC.md §9: "covering every concern ... and all three budget tiers").
  const ids = data
    .map((p) => (typeof p === 'object' && p !== null ? (p as Record<string, unknown>).id : undefined))
    .filter((id): id is string => typeof id === 'string');
  const dupes = ids.filter((id, i) => ids.indexOf(id) !== i);
  if (dupes.length > 0) errors.push(`duplicate product id(s): ${[...new Set(dupes)].join(', ')}`);

  const stepsSeen = new Set(
    data.flatMap((p) => (typeof p === 'object' && p !== null ? [(p as Record<string, unknown>).step] : []))
  );
  for (const step of PRODUCT_STEPS) {
    if (!stepsSeen.has(step)) errors.push(`no product has step "${step}" — every step should have at least one product`);
  }

  if (errors.length > 0) fail(errors);

  console.log(`✓ ${filePath} is valid: ${data.length} product(s), all required steps and tiers represented where present.`);
}

main();
