import Image from 'next/image';

// Hero illustration: a sample portrait under a glowing face-landmark mesh,
// echoing the real MediaPipe face-detection step the app runs on upload.
// Always-dark by design (same choice as the camera viewfinder on /upload),
// independent of the site's light/dark theme. Hover plays a scan-line sweep
// top-to-bottom. Portrait is an AI-generated sample face, not a real person.
export default function FaceScanIllustration() {
  return (
    <div className="group relative aspect-square w-full overflow-hidden rounded-3xl bg-[image:linear-gradient(160deg,#0a0f1a,#0d1b2a)] shadow-lg">
      <Image
        src="/hero-face-sample.webp"
        alt=""
        fill
        sizes="(min-width: 1024px) 320px, 256px"
        priority
        className="object-cover opacity-90 scale-[1.2] -translate-y-[7%]"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[image:linear-gradient(180deg,rgba(10,15,26,0.15),rgba(10,15,26,0.55)_70%,rgba(10,15,26,0.85))]"
      />
      <div
        aria-hidden="true"
        className="absolute left-1/2 top-1/2 h-48 w-48 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#2dd4bf] opacity-20 blur-3xl"
      />

      <div className="absolute left-3 top-3 z-10 flex items-center gap-1.5 rounded-full bg-black/40 px-2.5 py-1 backdrop-blur-sm">
        <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-[#2dd4bf]" />
        <span className="text-[10px] font-medium tracking-wide text-white/80">SAMPLE · FACE SCAN</span>
      </div>
      <div className="absolute right-3 top-3 z-10 rounded-full bg-black/40 px-2.5 py-1 backdrop-blur-sm">
        <span className="text-[10px] font-medium tracking-wide text-white/80">AI analysis</span>
      </div>

      <svg viewBox="0 0 400 400" className="absolute inset-0 h-full w-full" role="img" aria-hidden="true" focusable="false">
        <defs>
          <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="2.2" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <ellipse
          cx="203"
          cy="147"
          rx="80"
          ry="101"
          fill="none"
          stroke="#2dd4bf"
          strokeWidth="1.5"
          opacity="0.5"
          filter="url(#glow)"
        />

        <g
          className="transition-opacity duration-300 group-hover:[animation:scan-mesh_2s_ease-in-out_infinite]"
          opacity="0.75"
          filter="url(#glow)"
          transform="translate(5, -18)"
        >
          <g stroke="#5eead4" strokeWidth="1">
            <path d="M160 170 172 184 184 172" fill="none" />
            <path d="M216 172 228 184 240 170" fill="none" />
            <path d="M172 184 200 210 228 184" fill="none" />
            <path d="M200 210 188 236 212 236 200 210" fill="none" />
            <path d="M172 184 160 220 188 236" fill="none" />
            <path d="M228 184 240 220 212 236" fill="none" />
            <path d="M160 220 170 260 188 236" fill="none" />
            <path d="M240 220 230 260 212 236" fill="none" />
            <path d="M170 260 200 276 230 260" fill="none" />
          </g>
          <g fill="#ecfeff">
            <circle cx="160" cy="170" r="2.75" />
            <circle cx="172" cy="184" r="2.75" />
            <circle cx="184" cy="172" r="2.75" />
            <circle cx="216" cy="172" r="2.75" />
            <circle cx="228" cy="184" r="2.75" />
            <circle cx="240" cy="170" r="2.75" />
            <circle cx="200" cy="210" r="2.75" />
            <circle cx="188" cy="236" r="2.75" />
            <circle cx="212" cy="236" r="2.75" />
            <circle cx="160" cy="220" r="2.75" />
            <circle cx="240" cy="220" r="2.75" />
            <circle cx="170" cy="260" r="2.75" />
            <circle cx="230" cy="260" r="2.75" />
            <circle cx="200" cy="276" r="2.75" />
          </g>
        </g>

        <g fill="none" stroke="#5eead4" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" opacity="0.6">
          <path d="M28 70V46a16 16 0 0 1 16-16h24" />
          <path d="M332 30h24a16 16 0 0 1 16 16v24" />
          <path d="M372 330v24a16 16 0 0 1-16 16h-24" />
          <path d="M68 370H44a16 16 0 0 1-16-16v-24" />
        </g>
      </svg>

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 h-0.5 bg-[image:linear-gradient(90deg,transparent,#5eead4,transparent)] opacity-0 shadow-[0_0_16px_3px_#2dd4bf] transition-opacity duration-300 group-hover:[animation:scan-line_1.8s_ease-in-out_infinite]"
        style={{ top: '4%' }}
      />
    </div>
  );
}
