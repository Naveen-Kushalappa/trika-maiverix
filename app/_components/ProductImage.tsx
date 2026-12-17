'use client';

import { useState } from 'react';
import type { ReactNode } from 'react';
import Image from 'next/image';
import type { ProductStep } from '@/lib/catalogue';
import { productImageSrc } from '@/lib/recommendations';
import type { RecommendedProduct } from '@/lib/recommendations';

// One flat drawing per step, used until a product has a real photo. They share
// one look: brand body with a darker side, sage closure, pale label with a
// symbol. No text and no brand packaging.
const DRAWINGS: Record<ProductStep, ReactNode> = {
  cleanser: (
    // Pump bottle, bubbles on the label
    <>
      <ellipse cx="80" cy="147" rx="42" ry="5" className="fill-brand opacity-15" />
      <rect x="76" y="32" width="9" height="18" className="fill-brand-dark" />
      <path d="M48 20h36a7 7 0 0 1 7 7v9H60c-3 0-5 2-5 5v4h-7z" className="fill-sage" />
      <rect x="63" y="46" width="34" height="13" rx="3" className="fill-sage" />
      <rect x="46" y="57" width="68" height="88" rx="14" className="fill-brand" />
      <path d="M98 57h2a14 14 0 0 1 14 14v60a14 14 0 0 1-14 14h-2z" className="fill-brand-dark" />
      <rect x="55" y="80" width="50" height="46" rx="6" className="fill-surface" />
      <circle cx="74" cy="106" r="9" className="fill-brand" />
      <circle cx="90" cy="96" r="6" className="fill-sage" />
      <circle cx="89" cy="114" r="3.5" className="fill-sage" />
    </>
  ),
  treatment: (
    // Dropper bottle, droplet on the label
    <>
      <ellipse cx="80" cy="147" rx="40" ry="5" className="fill-brand opacity-15" />
      <path d="M70 40V23a10 10 0 0 1 20 0v17z" className="fill-sage" />
      <rect x="64" y="37" width="32" height="18" rx="3" className="fill-brand-dark" />
      <path
        d="M68 55h24v6c0 4 3 6 8 8 8 3 12 8 12 16v46a14 14 0 0 1-14 14H62a14 14 0 0 1-14-14V85c0-8 4-13 12-16 5-2 8-4 8-8z"
        className="fill-brand"
      />
      <path
        d="M90 55h2v6c0 4 3 6 8 8 8 3 12 8 12 16v46a14 14 0 0 1-14 14h-2V77c0-8-6-8-6-16z"
        className="fill-brand-dark"
      />
      <rect x="56" y="84" width="48" height="46" rx="6" className="fill-surface" />
      <path d="M80 91c6 8 11 13 11 20a11 11 0 0 1-22 0c0-7 5-12 11-20z" className="fill-brand" />
      <path d="M75 108a6 6 0 0 0 5 9" fill="none" strokeWidth="3" strokeLinecap="round" className="stroke-sage" />
    </>
  ),
  moisturiser: (
    // Wide jar, leaf on the label
    <g transform="translate(0 -18)">
      <ellipse cx="80" cy="147" rx="50" ry="5" className="fill-brand opacity-15" />
      <rect x="30" y="54" width="100" height="30" rx="8" className="fill-sage" />
      <path d="M36 82h88v41a22 22 0 0 1-22 22H58a22 22 0 0 1-22-22z" className="fill-brand" />
      <path d="M108 82h16v41a22 22 0 0 1-22 22h-4c6-4 10-10 10-18z" className="fill-brand-dark" />
      <rect x="50" y="92" width="60" height="42" rx="6" className="fill-surface" />
      <path d="M65 124c-3-15 8-24 30-24 1 17-9 27-26 25z" className="fill-brand" />
      <path d="M64 128c5-9 11-14 20-18" fill="none" strokeWidth="3" strokeLinecap="round" className="stroke-sage" />
    </g>
  ),
  sunscreen: (
    // Tube standing on its cap, sun on the label
    <>
      <ellipse cx="80" cy="147" rx="36" ry="5" className="fill-brand opacity-15" />
      <path d="M44 28h72l-8 92H52z" className="fill-brand" />
      <path d="M102 28h14l-8 92H98z" className="fill-brand-dark" />
      <rect x="42" y="16" width="76" height="15" rx="3" className="fill-sage" />
      <path d="M54 118h52v18a9 9 0 0 1-9 9H63a9 9 0 0 1-9-9z" className="fill-sage" />
      <rect x="55" y="46" width="50" height="52" rx="6" className="fill-surface" />
      <circle cx="80" cy="72" r="9" className="fill-brand" />
      <path
        d="M80 54v4M80 86v4M62 72h4M94 72h4M67.3 59.3l2.8 2.8M89.9 81.9l2.8 2.8M92.7 59.3l-2.8 2.8M70.1 81.9l-2.8 2.8"
        fill="none"
        strokeWidth="3.5"
        strokeLinecap="round"
        className="stroke-sage"
      />
    </>
  ),
};

// Fills its parent, which must be `relative`. Shows the photo when the product
// has one inside the app, and the drawing when it has none or it fails to load.
export default function ProductImage({ product }: { product: RecommendedProduct }) {
  // The path that failed, not a plain flag, so the next product's photo still gets its turn.
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const src = productImageSrc(product);

  if (src && src !== failedSrc) {
    return (
      <Image
        src={src}
        alt={`${product.brand} ${product.name}`}
        fill
        sizes="(min-width: 768px) 208px, (min-width: 640px) 176px, 88px"
        onError={() => setFailedSrc(src)}
        className="object-contain p-2 mix-blend-multiply sm:p-4"
      />
    );
  }

  return (
    <svg
      viewBox="0 0 160 160"
      aria-hidden="true"
      focusable="false"
      className="absolute inset-0 m-auto h-20 w-20 sm:h-36 sm:w-36 md:h-40 md:w-40"
    >
      {DRAWINGS[product.step]}
    </svg>
  );
}
