# Portfolio — working notes

Project: `C:\Users\pc\Desktop\portfolio` on device "mohh" (Windows). Next.js 14 + Tailwind 3 + GSAP/Lenis, fonts Fraunces (serif) + JetBrains Mono. Palette in tailwind.config.ts: bg #0A0A09, ivory #F2EDE0, warm-gray #9C978A (dark); cream / ink / ink-muted (light, /about).

## Concept (confirmed 2026-09-15)
Whole site is one digital experience. Homepage = one scroll of four sections with a top-left `NN / 04` indicator that tracks scroll and is clickable:
01 INTRO (Hero) · 02 WORKS · 03 MY JOURNEY (AboutTeaser) · 04 CONTACT.
`/about`, `/works`, `/contact` are deeper pages. Nav is a floating panel that rises from below the viewport (MENU + trigger; hover expands; click rises; hover items show arrow; click anywhere / × to close; desktop ~420–520 × 260–340px, mobile 45–55% vh). Existing `components/FloatingNav.tsx` already matches this spec closely.

Rule: Mohh confirms before any code is written. Comps are provided per section; work proceeds one section at a time.

## Done — Hero (01/04)
Hero.tsx + HeroArc.tsx aligned to the hero comp: tagline "I design it. / I build it. / It ships." (three lines, staggered), location line under the clock removed, indicator restacked (rule beneath), left-aligned arrow scroll cue, fluid wordmark `clamp(4.5rem,19vw,22rem)`, subhead tracking 0.3em sized with vw, rule w-24, HeroArc toned down (stroke .09/.15, glow #CBB59A at 0.45). Bugs fixed: `metaGroupRef` was on `display:contents` (GSAP parallax never applied); headline wrapper swallowed hover meant for the focus zone (added pointer-events-none / auto).

## Next — AboutTeaser (03/04), pending Mohh's go
Gaps vs comp: index `02`→`03`; headline should be all-caps `FROM DESIGN / TO CODE.` (line 2 italic); add four process labels around the portrait (01 THINK tl, 02 DESIGN tr, 03 BUILD br, 04 REFINE bl) with tick lines; crosshair `+` marks in background; drop the extra `DESIGN → DEVELOPMENT` meta line; label row should be `03 / 04  MY JOURNEY` on one line with rule extending right; portrait is a raw `<img>` of a 2.7 MB PNG (`public/assets/aboutTeaser.PNG`) — move to next/image, add ring/vignette. Top-left `MOH` wordmark + top-right `MENU +` appear once past the hero (global chrome).

## Later
WORKS and CONTACT homepage sections; section-indicator scroll tracking; `/works` and `/contact` routes (currently 404 from FloatingNav).