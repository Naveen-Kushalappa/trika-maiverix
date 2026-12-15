import { test } from 'node:test';
import assert from 'node:assert/strict';
import { QUALITY_MESSAGES, FACE_CHECK_MESSAGES } from '../lib/qualityMessages.ts';

// Every reason code from spec section 8 must map to a non-empty string
const SPEC_QUALITY_REASONS = ['too_dark', 'blurry', 'face_not_visible', 'multiple_faces', 'filter_detected'] as const;
const SPEC_FACE_ERRORS = ['no_face', 'multiple_faces'] as const;

for (const reason of SPEC_QUALITY_REASONS) {
  test(`QUALITY_MESSAGES has a message for '${reason}'`, () => {
    const msg = QUALITY_MESSAGES[reason];
    assert.ok(typeof msg === 'string' && msg.length > 0, `missing or empty message for ${reason}`);
  });
}

for (const err of SPEC_FACE_ERRORS) {
  test(`FACE_CHECK_MESSAGES has a message for '${err}'`, () => {
    const msg = FACE_CHECK_MESSAGES[err];
    assert.ok(typeof msg === 'string' && msg.length > 0, `missing or empty message for ${err}`);
  });
}
