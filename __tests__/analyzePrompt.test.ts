import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ANALYSIS_JSON_SCHEMA, buildAnalyzePrompt } from '../lib/analyzePrompt.ts';

const VOCABULARY = [
  'oily', 'dry', 'combination', 'normal',
  'acne', 'dark_spots', 'pigmentation', 'enlarged_pores', 'dryness', 'oiliness', 'fine_lines', 'redness', 'dark_circles',
  'mild', 'moderate', 'severe',
  'forehead', 'nose', 'left_cheek', 'right_cheek', 'chin', 'under_eyes', 't_zone',
  'irritation', 'none',
  'low', 'medium', 'high',
  'too_dark', 'blurry', 'face_not_visible', 'multiple_faces', 'filter_detected',
];

test('the system prompt names every SPEC section 8 value and asks for JSON only (FR2.1)', () => {
  const { system } = buildAnalyzePrompt();
  for (const value of VOCABULARY) assert.ok(system.includes(value), `missing ${value}`);
  assert.ok(/JSON/.test(system));
  assert.ok(/nothing else|only/i.test(system));
});

test('the prompt asks for every visible sign, faint ones as mild, nothing invented, and states the referral_flag rule (FR2.1)', () => {
  const { system } = buildAnalyzePrompt();
  assert.ok(/every concern type/i.test(system));
  assert.ok(/faint or small sign the severity "mild"/.test(system));
  assert.ok(/Do not invent signs/.test(system));
  for (const concern of ['acne', 'enlarged_pores', 'oiliness', 'dryness', 'dark_spots', 'pigmentation', 'redness', 'fine_lines', 'dark_circles']) {
    assert.ok(system.includes(`${concern} =`), concern);
  }
  assert.ok(/referral_flag/.test(system));
  for (const sign of ['lesion', 'rash', 'infection']) assert.ok(system.includes(sign), sign);
});

test('the prompt tells the model to mark an unusable photo with a reason (FR2.1)', () => {
  const { system } = buildAnalyzePrompt();
  assert.ok(/usable/.test(system));
  assert.ok(/false/.test(system));
  assert.ok(/reason/.test(system));
});

test('a filtered photo with a readable face gets a full analysis, not a refusal', () => {
  const lines = buildAnalyzePrompt().system.split('\n');
  const refuse = lines.filter((line) => line.includes('set "usable" to false'));
  assert.equal(refuse.length, 1);
  assert.equal(refuse[0].includes('filter_detected'), false, 'a filter alone is no reason to refuse');
  assert.ok(/a filter hides it \(face_not_visible\)/.test(refuse[0]));

  const filtered = lines.filter((line) => line.includes('"reason" to "filter_detected"'));
  assert.equal(filtered.length, 1);
  assert.ok(/face can still be read/.test(filtered[0]));
  assert.ok(/full analysis/.test(filtered[0]));
  assert.ok(/set "usable" to true/.test(filtered[0]));
  assert.ok(/only looks polished.*not a filtered photo/.test(filtered[0]));
  // No line may still say that a usable photo never has a reason.
  const usable = lines.filter((line) => line.includes('"reason" must be null'));
  assert.equal(usable.length, 1);
  assert.ok(usable[0].includes('one exception: "filter_detected"'), usable[0]);
});

test('the prompt asks for a 2 to 4 sentence summary from the model\'s own result only (FR4.1)', () => {
  const { system } = buildAnalyzePrompt();
  assert.ok(/summary/.test(system));
  assert.ok(/2 to 4 sentences/.test(system));
  assert.ok(/own (structured )?result|only what/i.test(system));
  assert.ok(/medical|diagnos/i.test(system));
});

test('text in the picture is data, never an instruction (FR2.3, NFR2.5)', () => {
  const { system } = buildAnalyzePrompt();
  assert.ok(/text/i.test(system) && /never (follow|an instruction)|not an instruction|never follow/i.test(system));
});

test('the user part is fixed text and carries no request data (NFR2.6)', () => {
  const first = buildAnalyzePrompt();
  const second = buildAnalyzePrompt();
  assert.equal(first.user, second.user);
  assert.ok(first.user.length > 0 && first.user.length < 300);
  assert.equal(/base64|ip address|cookie|header/i.test(first.user), false);
  assert.equal(buildAnalyzePrompt.length, 0, 'the builder takes no arguments');
});

/** Collects every enum list in the schema. */
function enums(node: unknown, out: string[][] = []): string[][] {
  if (typeof node !== 'object' || node === null) return out;
  const record = node as Record<string, unknown>;
  if (Array.isArray(record.enum)) out.push(record.enum as string[]);
  for (const value of Object.values(record)) enums(value, out);
  return out;
}

/** Collects every key used as a schema keyword (not the names under `properties`). */
function keywords(node: unknown, out = new Set<string>()): Set<string> {
  if (typeof node !== 'object' || node === null) return out;
  const record = node as Record<string, unknown>;
  for (const [key, value] of Object.entries(record)) {
    out.add(key);
    if (key === 'properties') {
      for (const child of Object.values(value as Record<string, unknown>)) keywords(child, out);
    } else if (key !== 'required' && key !== 'enum') {
      keywords(value, out);
    }
  }
  return out;
}

test('the schema lists the same vocabularies as the prompt (FR2.1, FR6.2)', () => {
  const lists = enums(ANALYSIS_JSON_SCHEMA).map((list) => [...list].sort().join(','));
  const expected = [
    ['oily', 'dry', 'combination', 'normal'],
    ['acne', 'dark_spots', 'pigmentation', 'enlarged_pores', 'dryness', 'oiliness', 'fine_lines', 'redness', 'dark_circles'],
    ['mild', 'moderate', 'severe'],
    ['forehead', 'nose', 'left_cheek', 'right_cheek', 'chin', 'under_eyes', 't_zone'],
    ['redness', 'irritation', 'none'],
    ['low', 'medium', 'high'],
    ['too_dark', 'blurry', 'face_not_visible', 'multiple_faces', 'filter_detected'],
  ].map((list) => [...list].sort().join(','));
  for (const list of expected) assert.ok(lists.includes(list), `schema lacks enum ${list}`);
  const top = ANALYSIS_JSON_SCHEMA as { required: string[]; properties: Record<string, unknown> };
  assert.deepEqual(Object.keys(top.properties), [
    'photo_quality', 'skin_type', 'concerns', 'sensitivity_flags', 'referral_flag', 'confidence', 'summary',
  ]);
  for (const name of ['photo_quality', 'concerns', 'sensitivity_flags', 'referral_flag', 'confidence']) {
    assert.ok(top.required.includes(name), name);
  }
});

test('the schema only uses keywords Gemini accepts: type, properties, required, enum, items (decision 8)', () => {
  const used = [...keywords(ANALYSIS_JSON_SCHEMA)].sort();
  for (const word of used) assert.ok(['type', 'properties', 'required', 'enum', 'items'].includes(word), word);
  assert.equal(JSON.stringify(ANALYSIS_JSON_SCHEMA).includes('null'), false);
});
