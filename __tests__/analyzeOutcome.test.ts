import { test } from 'node:test';
import assert from 'node:assert/strict';
import { decideAnalyzeOutcome } from '../lib/analyzeOutcome.ts';
import { QUALITY_MESSAGES } from '../lib/qualityMessages.ts';
import { SPEC_EXAMPLE, GOOD_SUMMARY } from './analyzeFakes.ts';

const usableBody = { ...SPEC_EXAMPLE, summary: GOOD_SUMMARY };
const REASONS = ['too_dark', 'blurry', 'face_not_visible', 'multiple_faces', 'filter_detected'] as const;

const unusableBody = (reason: unknown) => ({
  photo_quality: { usable: false, reason },
  skin_type: null,
  concerns: [],
  sensitivity_flags: [],
  referral_flag: false,
  confidence: 'low',
  summary: null,
});

type Input = Parameters<typeof decideAnalyzeOutcome>[0];
const response = (status: number, body: unknown): Input => ({ kind: 'response', status, body });

// FR5.1
test('a usable photo with no filter: store the analysis, go to the report with no warning, and clear the consent', () => {
  const decision = decideAnalyzeOutcome(response(200, usableBody));
  assert.deepEqual(decision, { action: 'report', store: usableBody, warning: null, clearConsent: true });
});

test('a usable filtered photo: the analysis is stored with its reason and the exact warning is given', () => {
  const filtered = { ...usableBody, photo_quality: { usable: true, reason: 'filter_detected' } };
  assert.deepEqual(decideAnalyzeOutcome(response(200, filtered)), {
    action: 'report',
    store: filtered,
    // Written out here so that the test does not trust the module's own text.
    warning:
      'Your photo seems to have a filter, so these results may vary. For the best results, use a photo without filters.',
    clearConsent: true,
  });
});

test('the stored analysis holds only the section 8 fields and the summary (extra fields are dropped)', () => {
  const decision = decideAnalyzeOutcome(response(200, { ...usableBody, leaked: 'x', diagnosis: 'y' }));
  assert.equal(decision.action, 'report');
  assert.equal(JSON.stringify(decision).includes('leaked'), false);
});

test('an unusable photo: the retake message of each reason, nothing stored, consent cleared', () => {
  for (const reason of REASONS) {
    const decision = decideAnalyzeOutcome(response(200, unusableBody(reason)));
    assert.deepEqual(decision, { action: 'retake', message: QUALITY_MESSAGES[reason], clearConsent: true }, reason);
    assert.equal('store' in decision, false);
  }
});

test('an unusable photo with a null or unknown reason gets one generic retake message', () => {
  const generic = decideAnalyzeOutcome(response(200, unusableBody(null)));
  assert.equal(generic.action, 'retake');
  assert.ok(generic.action === 'retake' && generic.message.length > 10);
  for (const reason of [undefined, 'sunny', 5]) {
    assert.deepEqual(decideAnalyzeOutcome(response(200, unusableBody(reason))), generic, String(reason));
  }
  for (const reason of REASONS) {
    assert.notEqual(generic.action === 'retake' && generic.message, QUALITY_MESSAGES[reason]);
  }
});

// FR5.2
test('every API error code gives its own friendly message and a "Try again" action; consent is kept', () => {
  const codes = ['invalid_photo', 'payload_too_large', 'analysis_unavailable', 'analysis_busy', 'internal_error'];
  const messages = new Set<string>();
  const statuses: Record<string, number> = {
    invalid_photo: 400, payload_too_large: 413, analysis_unavailable: 503, analysis_busy: 503, internal_error: 500,
  };
  for (const code of codes) {
    const decision = decideAnalyzeOutcome(response(statuses[code], { error: { code, message: 'PROVIDER TEXT sk-secret' } }));
    assert.equal(decision.action, 'error', code);
    assert.ok(decision.action === 'error' && decision.retry === true);
    assert.ok(decision.action === 'error' && decision.message.length > 10);
    assert.equal(decision.clearConsent, false, code);
    // The server's own message text is never shown: the page has its own words.
    assert.equal(JSON.stringify(decision).includes('PROVIDER TEXT'), false);
    messages.add(decision.action === 'error' ? decision.message : '');
  }
  assert.equal(messages.size, codes.length, 'each code has its own message');
});

test('a network failure, a timeout and an invalid body each give a friendly "Try again" error', () => {
  const kinds: Input[] = [{ kind: 'network' }, { kind: 'timeout' }, { kind: 'invalid_body' }];
  const messages = new Set<string>();
  for (const input of kinds) {
    const decision = decideAnalyzeOutcome(input);
    assert.equal(decision.action, 'error', input.kind);
    assert.ok(decision.action === 'error' && decision.retry === true && decision.message.length > 10);
    assert.equal(decision.clearConsent, false, input.kind);
    messages.add(decision.action === 'error' ? decision.message : '');
  }
  assert.equal(messages.size, 3);
});

test('an unknown error code, a bad error body and a 200 that is not a valid analysis all give the generic error', () => {
  const bodies: Input[] = [
    response(500, { error: { code: 'surprise', message: 'x' } }),
    response(500, { error: 'text' }),
    response(502, null),
    response(500, 'Internal Server Error'),
    response(200, { photo_quality: { usable: true, reason: null } }),
    response(200, { ...usableBody, skin_type: 'sensitive' }),
    response(200, null),
    response(200, [usableBody]),
    response(404, usableBody),
  ];
  for (const input of bodies) {
    const decision = decideAnalyzeOutcome(input);
    assert.equal(decision.action, 'error', JSON.stringify(input));
    assert.ok(decision.action === 'error' && decision.retry === true);
    assert.equal(decision.clearConsent, false);
  }
});

// FR5.3
test('consent is cleared only for a successful response, usable or not', () => {
  const inputs: Input[] = [
    response(200, usableBody),
    response(200, unusableBody('blurry')),
    response(200, unusableBody(null)),
    response(400, { error: { code: 'invalid_photo', message: '' } }),
    response(503, { error: { code: 'analysis_busy', message: '' } }),
    response(200, { nonsense: true }),
    { kind: 'network' },
    { kind: 'timeout' },
    { kind: 'invalid_body' },
  ];
  assert.deepEqual(
    inputs.map((input) => decideAnalyzeOutcome(input).clearConsent),
    [true, true, true, false, false, false, false, false, false],
  );
});
