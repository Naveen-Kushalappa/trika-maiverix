// ponytail: stub — replace with real vision AI call when provider is confirmed (spec open decision #2)
import type { NextRequest } from 'next/server';

const HAPPY_ANALYSIS = {
  photo_quality: { usable: true, reason: null },
  skin_type: 'combination',
  concerns: [
    { type: 'acne', severity: 'mild', zones: ['chin', 'forehead'] },
    { type: 'dark_spots', severity: 'moderate', zones: ['left_cheek', 'right_cheek'] },
  ],
  sensitivity_flags: ['redness'],
  referral_flag: false,
  confidence: 'medium',
  summary:
    'Your skin is combination type with mild acne on the chin and forehead, and moderate dark spots on the cheeks. The slight redness suggests some sensitivity to watch for.',
};

const QUALITY_FAIL = {
  photo_quality: { usable: false, reason: 'too_dark' },
  skin_type: null,
  concerns: [],
  sensitivity_flags: [],
  referral_flag: false,
  confidence: 'low',
  summary: null,
};

export async function POST(req: NextRequest) {
  // ?fail=quality triggers the error case — for dev/QA testing only
  const fail = req.nextUrl.searchParams.get('fail');
  const data = fail === 'quality' ? QUALITY_FAIL : HAPPY_ANALYSIS;
  await new Promise((r) => setTimeout(r, 800)); // simulate processing
  return Response.json(data);
}
