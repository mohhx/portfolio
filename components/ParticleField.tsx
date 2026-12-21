'use client';

import { useEffect, useRef, type RefObject } from 'react';
import { preloadPending, PRELOAD_MAX_MS } from '@/components/Preloader';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  layer: 'dust' | 'network' | 'depth';
  baseOpacity: number;
  dx: number; // drawn position this frame (base position + scroll pan, wrapped)
  dy: number;
}

// Scroll pan: the sky is a fixed layer behind the whole homepage, and as
// the page scrolls down each depth layer slides left at its own rate —
// dust barely, the big soft depth dots the most. Different rates per layer
// is what makes it read as the camera travelling right through space
// rather than a backdrop sliding. px of pan per px scrolled.
const PAN_RATE: Record<Particle['layer'], number> = {
  dust: 0.06,
  network: 0.12,
  depth: 0.22,
};

// Sky hop: when the active section changes (SectionIndicator fires a
// `section:change` event) the sky takes a fast, eased jump of travel on
// top of the scroll pan — a small warp between rooms. Distance is for the
// deepest layer; the others scale by their PAN_RATE share so the depth
// ordering holds during the hop too. Hops accumulate, never snap back.
const HOP_DISTANCE = 260; // px, deep layer
const HOP_DURATION_MS = 300;

// The sky quietens in the last room (section 04): stars dim to this
// share of their brightness, the network stops linking, meteors stop.
// Eased, so arriving feels like settling rather than a switch.
const QUIET_SECTION = '04';
const QUIET_STAR_ALPHA = 0.45;
const QUIET_EASE = 0.035; // per frame → ~1 s to settle

const DUST_COUNT = 85;
const NETWORK_COUNT = 46;
const DEPTH_COUNT = 9;
const LINK_DISTANCE = 130;
const LINK_LIFE_MIN = 40; // frames a link can persist before it's allowed to drop
const CURSOR_RADIUS = 200;
const CURSOR_FIELD_STRENGTH = 0.045;
const DAMPING = 0.965;

// Orbital trail: same curve as HeroArc.tsx ("M 420 260 Q 1050 40 1500 470 T
// 1780 900" in a 1920x1080 viewBox). Kept in sync manually — if the arc's
// path changes there, mirror the control points here.
const ARC_P0 = { x: 420, y: 260 };
const ARC_C1 = { x: 1050, y: 40 };
const ARC_JOINT = { x: 1500, y: 470 }; // also the glow origin in HeroArc
const ARC_C2 = { x: 1950, y: 900 };
const ARC_P2 = { x: 1780, y: 900 };
const VIEWBOX_W = 1920;
const VIEWBOX_H = 1080;
const TRAIL_COUNT = 52;
const TRAIL_BRIGHT_COUNT = 4;
const TRAIL_ACCENT = { r: 203, g: 181, b: 154 }; // #CBB59A — desaturated warm ivory, same as the satellite
const TRAIL_PARALLAX_STRENGTH = 16; // ±8px at full cursor throw, per spec's "particles ±8px"
const TRAIL_PARALLAX_EASE = 0.06; // damped interpolation, per spec's cursor-interaction note
const TRAIL_FOCUS_TARGET = 1.5; // opacity multiplier while the visual half is hovered
const TRAIL_FOCUS_EASE = 0.08;

// Satellite: the light that lives on the arc. Left alone it drifts along
// the curve, slowing into the ends of the visible span and turning back.
// It is skittish: bring the cursor within SAT_REPEL_RADIUS of the *orb*
// and it darts away along the arc — the push is the cursor offset
// projected onto the arc's tangent, so it always flees along the curve,
// never off it — flaring as it goes, then settles and resumes drifting.
// Positions are expressed in the same s ∈ [-1, 1] parameter the trail
// uses, so trail particles can brighten by how close they are to it.
const SAT_IDLE_SPEED = 2 / 1500; // one end-to-end pass ≈ 25s at 60fps (slower near the ends)
const SAT_REPEL_RADIUS = 90; // viewBox px from the orb; scaled to canvas at runtime
const SAT_REPEL_PUSH = 0.0011; // s-units of velocity added per frame at zero distance
const SAT_REPEL_DAMPING = 0.9; // per-frame velocity decay → short, decisive skitter
const SAT_END_BOUNCE = 0.45; // velocity kept when it hits the end of the visible span
const SAT_STARTLE_RISE = 0.18; // how fast the flare comes up when the cursor is close…
const SAT_STARTLE_FALL = 0.035; // …and how slowly it settles afterwards
const SAT_RING_FRAMES = 42; // one ring pulse per startle, this long
const SAT_ARC_SAMPLES = 96; // resolution of the nearest-point lookup
const SAT_TAIL_COUNT = 7;
const SAT_TAIL_SPACING = 0.011; // s-units between tail dots
const SAT_HALO_RADIUS = 64; // viewBox px
const SAT_SEGMENT_HALF = 0.09; // half-length, in s-units, of the arc that brightens under the node
const SAT_TRAIL_BOOST_RANGE = 0.2; // trail particles within this |Δs| brighten…
const SAT_TRAIL_BOOST = 1.4; // …by up to this much extra opacity multiplier
const SAT_COLOR = { r: 203, g: 181, b: 154 };

// Shooting stars: a thin ivory streak now and then, random heading, never
// through the headline's quiet zone. Off under reduced motion (the
// animation loop doesn't run there); half as frequent on touch.
const METEOR_MIN_GAP_S = 7;
const METEOR_MAX_GAP_S = 15;
const METEOR_FIRST_MIN_S = 3; // stay out of the way of the intro animation
const METEOR_FIRST_MAX_S = 6;
const METEOR_LIFE_FRAMES = 54; // ≈ 0.9s
const METEOR_TRAVEL_RATIO = 0.22; // of max(width, height)
const METEOR_TAIL_RATIO = 0.55; // tail length as a share of travel
const METEOR_FPS = 60; // scheduling only — the loop itself is rAF-driven

interface Meteor {
  x: number; // head position
  y: number;
  vx: number; // px per frame
  vy: number;
  age: number;
  tail: number; // px
}

interface TrailParticle {
  x: number;
  y: number;
  s: number; // arc parameter this particle was seeded at (see arcPoint)
  r: number;
  opacity: number;
  color: { r: number; g: number; b: number };
  phase: number;
  amp: number;
  freq: number;
  reactMultiplier: number; // cursor-parallax strength: brighter/closer particles react a touch more
  dispX: number; // current lagged displacement (chases the environment offset, not the cursor directly)
  dispY: number;
  lagEase: number; // per-particle, unsynchronized — some nodes lag more than others
}

// Quiet zone: roughly where "Moh" sits (left third, vertically centered).
// Particles spawn less densely here and drift away from it gently.
const QUIET_ZONE = { xRatio: 0.32, yRatio: 0.5, radiusRatio: 0.26 };

function isTouchOnly() {
  return window.matchMedia('(pointer: coarse)').matches;
}

function quadPoint(
  p0: { x: number; y: number },
  c: { x: number; y: number },
  p1: { x: number; y: number },
  t: number
) {
  const mt = 1 - t;
  return {
    x: mt * mt * p0.x + 2 * mt * t * c.x + t * t * p1.x,
    y: mt * mt * p0.y + 2 * mt * t * c.y + t * t * p1.y,
  };
}

// s in [-1, 1]: 0 is the arc's joint/glow point, -1 is segment-1's start,
// 1 is segment-2's end. Mirrors HeroArc's two quadratic segments exactly.
function arcPoint(s: number) {
  if (s < 0) return quadPoint(ARC_P0, ARC_C1, ARC_JOINT, 1 + s);
  return quadPoint(ARC_JOINT, ARC_C2, ARC_P2, s);
}

// Reproduces SVG preserveAspectRatio="xMidYMid slice" so canvas-space
// particles line up with the HeroArc SVG regardless of viewport size.
function mapViewBoxToCanvas(vx: number, vy: number, width: number, height: number) {
  const scale = Math.max(width / VIEWBOX_W, height / VIEWBOX_H);
  const offsetX = (width - VIEWBOX_W * scale) / 2;
  const offsetY = (height - VIEWBOX_H * scale) / 2;
  return { x: offsetX + vx * scale, y: offsetY + vy * scale };
}

interface ParticleFieldProps {
  /** Which headline word (if any) is currently hovered. */
  hoverMode?: 'developer' | 'designer' | null;
  /** True while the cursor is over the hero's visual half — see HeroArc's
   * matching `focused` prop and the orbital spec's "focus state" (§14). */
  focused?: boolean;
  /** The hero section. The canvas is position:fixed so the sky persists
   * under every homepage section, but the arc, its trail and the orb are
   * hero furniture: they are drawn relative to this element's bounding
   * rect, so they scroll away with the headline. */
  anchorRef?: RefObject<HTMLElement | null>;
}

// developer: pulls the network layer tighter, more visible links.
// designer: warms the particle tint from ivory toward a soft amber.
const DEVELOPER_LINK_DISTANCE = 190;
const DESIGNER_TINT = { r: 245, g: 214, b: 170 };
const IVORY = { r: 242, g: 237, b: 224 };
const TINT_LERP = 0.08; // per-frame easing toward the target tint

export default function ParticleField({
  hoverMode = null,
  focused = false,
  anchorRef,
}: ParticleFieldProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const hoverModeRef = useRef(hoverMode);
  const focusedRef = useRef(focused);

  useEffect(() => {
    hoverModeRef.current = hoverMode;
  }, [hoverMode]);

  useEffect(() => {
    focusedRef.current = focused;
  }, [focused]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    const touchOnly = isTouchOnly();
    const lightMode = touchOnly; // mobile/tablet: lighter particle load, no cursor field

    let width = 0; // canvas = viewport
    let height = 0;
    // the hero's box — the coordinate space of the arc, trail and orb.
    // Read each frame so the orb tracks the arc exactly as it scrolls away.
    let arcW = 0;
    let arcH = 0;
    let arcRect = { left: 0, top: 0, bottom: 0 };
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let particles: Particle[] = [];
    let trailParticles: TrailParticle[] = [];
    let mouse = { x: -9999, y: -9999 };
    let trailParallax = { x: 0, y: 0 };
    let trailFocus = 1;
    let animationFrame = 0;
    let frame = 0;
    let tint = { ...IVORY };

    // satellite state — s is the arc parameter, dir the direction of travel
    // (the tail streams out behind it), following = cursor currently has it
    let arcSamples: { x: number; y: number; s: number }[] = [];
    // the span of s that is actually on-canvas at this aspect ratio — the
    // arc's lower-right end leaves the viewport on anything squarer than
    // 16:9, and the light should never idle somewhere nobody can see it
    let sRange = { min: -1, max: 1 };
    // s: arc parameter · dir: direction of travel (tail streams behind) ·
    // vel: repel velocity in s-units/frame · startle: 0..1 flare level ·
    // ring: frames since the last ring pulse began (-1 = none active)
    const sat = { s: 0, dir: 1, vel: 0, startle: 0, ring: -1 };
    let meteors: Meteor[] = [];
    let nextMeteorFrame = 0;

    // active hops (start time + signed distance) and the total of finished ones
    let hops: { start: number; dist: number }[] = [];
    let hopSettled = 0;

    // 0 = the sky as usual, 1 = fully quiet (section 04)
    let quiet = 0;
    let quietTarget = 0;

    const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);

    // total hop travel for the deep layer right now (px, +ve = sky moves left)
    const hopOffset = (now: number) => {
      let live = 0;
      const remaining: typeof hops = [];
      for (const h of hops) {
        const t = Math.min(1, (now - h.start) / HOP_DURATION_MS);
        if (t >= 1) hopSettled += h.dist;
        else {
          live += h.dist * easeOutCubic(t);
          remaining.push(h);
        }
      }
      hops = remaining;
      return hopSettled + live;
    };

    const handleSectionChange = (e: Event) => {
      const detail = (e as CustomEvent<{ direction?: number; to?: string }>).detail;
      const direction = detail?.direction === -1 ? -1 : 1;
      hops.push({ start: performance.now(), dist: HOP_DISTANCE * direction });
      quietTarget = detail?.to === QUIET_SECTION ? 1 : 0;
    };

    // scale of the arc's 1920×1080 viewBox into the hero box (slice fit)
    const canvasScale = () =>
      Math.max(arcW / VIEWBOX_W, arcH / VIEWBOX_H);

    const readAnchor = () => {
      const el = anchorRef?.current;
      if (el) {
        const r = el.getBoundingClientRect();
        arcRect = { left: r.left, top: r.top, bottom: r.bottom };
        return { w: r.width, h: r.height };
      }
      arcRect = { left: 0, top: 0, bottom: height };
      return { w: width, h: height };
    };

    const resize = () => {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const a = readAnchor();
      arcW = a.w || width;
      arcH = a.h || height;
      sampleArc();
    };

    // wrap a panned x back into the canvas (with the same 10px slack the
    // drift wrap uses) so panned layers are seamless
    const wrapX = (x: number) => {
      const span = width + 20;
      return ((((x + 10) % span) + span) % span) - 10;
    };

    // Pre-map the arc into hero space so the visible-span lookup is a
    // cheap linear scan rather than per-frame curve maths.
    const sampleArc = () => {
      const margin = 24;
      const all = Array.from({ length: SAT_ARC_SAMPLES + 1 }, (_, i) => {
        const s = -1 + (2 * i) / SAT_ARC_SAMPLES;
        const vb = arcPoint(s);
        const pt = mapViewBoxToCanvas(vb.x, vb.y, arcW, arcH);
        return { x: pt.x, y: pt.y, s };
      });
      const onCanvas = (p: { x: number; y: number }) =>
        p.x >= -margin &&
        p.x <= arcW + margin &&
        p.y >= -margin &&
        p.y <= arcH + margin;
      // Split into contiguous on-canvas runs (the arc can dip out of view
      // and re-enter, so a plain filter would span the gap). Prefer the run
      // containing the joint (s = 0); on narrow portrait screens the joint
      // is off-canvas, so fall back to the longest run; if nothing is on
      // canvas at all, use the whole arc.
      const runs: { lo: number; hi: number }[] = [];
      for (let i = 0; i < all.length; i++) {
        if (!onCanvas(all[i])) continue;
        const last = runs[runs.length - 1];
        if (last && last.hi === i - 1) last.hi = i;
        else runs.push({ lo: i, hi: i });
      }
      const jointIndex = Math.round(SAT_ARC_SAMPLES / 2);
      const run =
        runs.find((r) => r.lo <= jointIndex && jointIndex <= r.hi) ??
        runs.reduce<{ lo: number; hi: number } | null>(
          (best, r) => (!best || r.hi - r.lo > best.hi - best.lo ? r : best),
          null
        ) ?? { lo: 0, hi: all.length - 1 };
      arcSamples = all.slice(run.lo, run.hi + 1);
      sRange = {
        min: arcSamples[0].s,
        max: arcSamples[arcSamples.length - 1].s,
      };
      sat.s = Math.max(sRange.min, Math.min(sRange.max, sat.s));
    };

    // position in hero space (draw under a translate(arcRect.left/top))
    const satCanvasPos = (s: number) => {
      const vb = arcPoint(Math.max(-1, Math.min(1, s)));
      return mapViewBoxToCanvas(vb.x, vb.y, arcW, arcH);
    };

    // unit tangent of the arc at s, pointing toward increasing s
    const arcTangent = (s: number) => {
      const a = satCanvasPos(s - 0.01);
      const b = satCanvasPos(s + 0.01);
      const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      return { x: (b.x - a.x) / len, y: (b.y - a.y) / len };
    };

    const drawSatellite = (s: number, focusMultiplier = 1) => {
      const scale = canvasScale();
      const focus = Math.min(focusMultiplier, 1.3);
      const pos = satCanvasPos(s);
      const startle = sat.startle; // 0 at rest → 1 fully spooked
      const flare = 1 + 0.7 * startle;

      // local brightening of the arc itself, fading out either side of the node
      const steps = 24;
      ctx.lineWidth = 1;
      ctx.lineCap = 'round';
      for (let i = 0; i < steps; i++) {
        const k0 = -1 + (2 * i) / steps;
        const k1 = -1 + (2 * (i + 1)) / steps;
        const s0 = s + k0 * SAT_SEGMENT_HALF;
        const s1 = s + k1 * SAT_SEGMENT_HALF;
        if (s1 < -1 || s0 > 1) continue;
        const a = satCanvasPos(s0);
        const b = satCanvasPos(s1);
        const mid = Math.abs((k0 + k1) / 2);
        const alpha = (1 - mid) * (1 - mid) * 0.38 * focus;
        ctx.strokeStyle = `rgba(${IVORY.r},${IVORY.g},${IVORY.b},${alpha})`;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }

      // tail: streams out behind the direction of travel
      for (let i = 1; i <= SAT_TAIL_COUNT; i++) {
        const ts = s - sat.dir * i * SAT_TAIL_SPACING;
        if (ts < -1 || ts > 1) continue;
        const t = 1 - i / (SAT_TAIL_COUNT + 1);
        const p = satCanvasPos(ts);
        ctx.beginPath();
        ctx.fillStyle = `rgba(${SAT_COLOR.r},${SAT_COLOR.g},${SAT_COLOR.b},${0.5 * t * t})`;
        ctx.arc(p.x, p.y, (0.4 + 1.3 * t) * Math.max(1, scale * 0.8), 0, Math.PI * 2);
        ctx.fill();
      }

      // ring pulse — one per startle, expands and fades
      if (sat.ring >= 0) {
        const t = sat.ring / SAT_RING_FRAMES; // 0..1
        const eased = 1 - (1 - t) * (1 - t);
        const ringR = (6 + 46 * eased) * Math.max(1, scale * 0.9);
        ctx.beginPath();
        ctx.strokeStyle = `rgba(${IVORY.r},${IVORY.g},${IVORY.b},${0.45 * (1 - t)})`;
        ctx.lineWidth = 1;
        ctx.arc(pos.x, pos.y, ringR, 0, Math.PI * 2);
        ctx.stroke();
      }

      // halo — swells and brightens with startle
      const haloR = SAT_HALO_RADIUS * scale * flare;
      const haloA = Math.min(1, focus * (1 + 0.9 * startle));
      const halo = ctx.createRadialGradient(pos.x, pos.y, 0, pos.x, pos.y, haloR);
      halo.addColorStop(0, `rgba(${SAT_COLOR.r},${SAT_COLOR.g},${SAT_COLOR.b},${0.26 * haloA})`);
      halo.addColorStop(0.4, `rgba(${SAT_COLOR.r},${SAT_COLOR.g},${SAT_COLOR.b},${0.07 * haloA})`);
      halo.addColorStop(1, `rgba(${SAT_COLOR.r},${SAT_COLOR.g},${SAT_COLOR.b},0)`);
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, haloR, 0, Math.PI * 2);
      ctx.fill();

      // core
      const coreScale = Math.max(1, scale * 0.9) * (1 + 0.45 * startle);
      ctx.beginPath();
      ctx.fillStyle = `rgba(${SAT_COLOR.r},${SAT_COLOR.g},${SAT_COLOR.b},${0.4 + 0.3 * startle})`;
      ctx.arc(pos.x, pos.y, 5 * coreScale, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.fillStyle = `rgba(${IVORY.r},${IVORY.g},${IVORY.b},0.95)`;
      ctx.arc(pos.x, pos.y, 2.1 * coreScale, 0, Math.PI * 2);
      ctx.fill();
    };

    // Advance the satellite one frame. Idle drift slows into the ends of
    // the visible span so the turn-around reads as a glide. A cursor close
    // to the orb adds velocity *away from it along the arc*; that velocity
    // decays quickly, so it reads as a startled dart rather than a chase.
    const stepSatellite = (cursorOnCanvas: boolean) => {
      const prev = sat.s;
      const pos = satCanvasPos(sat.s);
      let proximity = 0; // 1 = cursor on the orb, 0 = outside the radius

      // only the visual (right) half of the hero is interactive — over the
      // wordmark side the light ignores the cursor and keeps drifting.
      // Cursor is in viewport space; the orb is in hero space, so offset.
      const cursorOnVisualHalf = cursorOnCanvas && mouse.x >= width / 2;
      if (!lightMode && cursorOnVisualHalf) {
        const dx = mouse.x - arcRect.left - pos.x;
        const dy = mouse.y - arcRect.top - pos.y;
        const dist = Math.hypot(dx, dy);
        const radius = SAT_REPEL_RADIUS * canvasScale();
        if (dist < radius) {
          proximity = 1 - dist / radius;
          // which way along the arc is "away"? project the cursor offset
          // onto the tangent; flee in the opposite sign. A cursor sitting
          // dead-centre gets no side, so keep whatever way it was going.
          const t = arcTangent(sat.s);
          const side = dx * t.x + dy * t.y;
          const away = Math.abs(side) < 0.5 ? sat.dir : -Math.sign(side);
          sat.vel += away * SAT_REPEL_PUSH * proximity * proximity;
        }
      }

      // flare rises fast, settles slow; a ring pulse fires on each fresh startle
      const wasCalm = sat.startle < 0.08;
      sat.startle +=
        (proximity - sat.startle) *
        (proximity > sat.startle ? SAT_STARTLE_RISE : SAT_STARTLE_FALL);
      if (wasCalm && sat.startle >= 0.08 && sat.ring < 0) sat.ring = 0;
      if (sat.ring >= 0) sat.ring = sat.ring >= SAT_RING_FRAMES ? -1 : sat.ring + 1;

      // idle drift, normalised to the visible span, plus any repel velocity
      const half = Math.max(1e-3, (sRange.max - sRange.min) / 2);
      const u = (sat.s - (sRange.min + half)) / half; // -1..1
      const easeEnds = 0.3 + 0.7 * (1 - u * u);
      sat.s += sat.dir * SAT_IDLE_SPEED * easeEnds + sat.vel;
      sat.vel *= SAT_REPEL_DAMPING;

      if (sat.s >= sRange.max) {
        sat.s = sRange.max;
        sat.dir = -1;
        sat.vel = -Math.abs(sat.vel) * SAT_END_BOUNCE;
      } else if (sat.s <= sRange.min) {
        sat.s = sRange.min;
        sat.dir = 1;
        sat.vel = Math.abs(sat.vel) * SAT_END_BOUNCE;
      }

      const delta = sat.s - prev;
      if (Math.abs(delta) > 1e-5) sat.dir = Math.sign(delta);
    };

    // ── shooting stars ──────────────────────────────────────────────────
    const scheduleMeteor = (first = false) => {
      const min = first ? METEOR_FIRST_MIN_S : METEOR_MIN_GAP_S;
      const max = first ? METEOR_FIRST_MAX_S : METEOR_MAX_GAP_S;
      const gapS = (min + Math.random() * (max - min)) * (lightMode ? 2 : 1);
      nextMeteorFrame = frame + Math.round(gapS * METEOR_FPS);
    };

    const spawnMeteor = () => {
      const travel = METEOR_TRAVEL_RATIO * Math.max(width, height);
      const qx = QUIET_ZONE.xRatio * width;
      const qy = QUIET_ZONE.yRatio * height;
      const qr = QUIET_ZONE.radiusRatio * Math.max(width, height) * 1.15;

      for (let attempt = 0; attempt < 10; attempt++) {
        const angle = Math.random() * Math.PI * 2;
        const dirX = Math.cos(angle);
        const dirY = Math.sin(angle);
        // start well inside the canvas so the whole streak is seen
        const sx = width * (0.08 + Math.random() * 0.84);
        const sy = height * (0.06 + Math.random() * 0.7);
        const ex = sx + dirX * travel;
        const ey = sy + dirY * travel;
        const mx = (sx + ex) / 2;
        const my = (sy + ey) / 2;
        const clearOfQuiet = [
          [sx, sy],
          [mx, my],
          [ex, ey],
        ].every(([x, y]) => Math.hypot(x - qx, y - qy) > qr);
        const endsOnCanvas =
          ex > -40 && ex < width + 40 && ey > -40 && ey < height + 40;
        if (!clearOfQuiet || !endsOnCanvas) continue;

        meteors.push({
          x: sx,
          y: sy,
          vx: (dirX * travel) / METEOR_LIFE_FRAMES,
          vy: (dirY * travel) / METEOR_LIFE_FRAMES,
          age: 0,
          tail: travel * METEOR_TAIL_RATIO,
        });
        return;
      }
    };

    const stepMeteors = () => {
      if (frame >= nextMeteorFrame) {
        // no new meteors once the sky has mostly settled; the schedule
        // keeps ticking so one arrives soon after leaving the last room
        if (quiet < 0.5) spawnMeteor();
        scheduleMeteor();
      }

      meteors = meteors.filter((m) => m.age <= METEOR_LIFE_FRAMES);
      for (const m of meteors) {
        const t = m.age / METEOR_LIFE_FRAMES;
        // quick ramp in, long fade out
        const envelope = t < 0.15 ? t / 0.15 : 1 - (t - 0.15) / 0.85;
        const speed = Math.hypot(m.vx, m.vy) || 1;
        const tailLen = m.tail * Math.min(1, t / 0.35); // tail grows out behind the head
        const tx = m.x - (m.vx / speed) * tailLen;
        const ty = m.y - (m.vy / speed) * tailLen;

        const grad = ctx.createLinearGradient(m.x, m.y, tx, ty);
        grad.addColorStop(0, `rgba(${IVORY.r},${IVORY.g},${IVORY.b},${0.85 * envelope})`);
        grad.addColorStop(0.25, `rgba(${IVORY.r},${IVORY.g},${IVORY.b},${0.3 * envelope})`);
        grad.addColorStop(1, `rgba(${IVORY.r},${IVORY.g},${IVORY.b},0)`);
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(m.x, m.y);
        ctx.lineTo(tx, ty);
        ctx.stroke();

        ctx.beginPath();
        ctx.fillStyle = `rgba(${IVORY.r},${IVORY.g},${IVORY.b},${0.95 * envelope})`;
        ctx.arc(m.x, m.y, 1.6, 0, Math.PI * 2);
        ctx.fill();

        m.x += m.vx;
        m.y += m.vy;
        m.age++;
      }
    };

    const quietWeight = (x: number, y: number) => {
      const qx = QUIET_ZONE.xRatio * width;
      const qy = QUIET_ZONE.yRatio * height;
      const qr = QUIET_ZONE.radiusRatio * Math.max(width, height);
      const dist = Math.hypot(x - qx, y - qy);
      // 0 near the quiet zone center, ramps to 1 further away
      return Math.min(1, dist / qr);
    };

    const spawnPoint = () => {
      // Bias spawn toward the right side / away from the quiet zone by
      // resampling a point that lands inside the quiet zone ~60% of the time.
      let x = Math.random() * width;
      let y = Math.random() * height;
      let attempts = 0;
      while (quietWeight(x, y) < 0.35 && attempts < 3) {
        x = Math.random() * width;
        y = Math.random() * height;
        attempts++;
      }
      return { x, y };
    };

    const createParticles = () => {
      const dustCount = lightMode ? Math.round(DUST_COUNT * 0.45) : DUST_COUNT;
      const networkCount = lightMode
        ? Math.round(NETWORK_COUNT * 0.3)
        : NETWORK_COUNT;
      const depthCount = lightMode ? Math.round(DEPTH_COUNT * 0.4) : DEPTH_COUNT;

      const dust: Particle[] = Array.from({ length: dustCount }, () => {
        const p = spawnPoint();
        return {
          ...p,
          vx: (Math.random() - 0.5) * 0.08,
          vy: (Math.random() - 0.5) * 0.08,
          r: Math.random() * 0.8 + 0.3,
          layer: 'dust',
          baseOpacity: Math.random() * 0.15 + 0.08,
          dx: p.x,
          dy: p.y,
        };
      });

      const network: Particle[] = Array.from({ length: networkCount }, () => {
        const p = spawnPoint();
        return {
          ...p,
          vx: (Math.random() - 0.5) * 0.1,
          vy: (Math.random() - 0.5) * 0.1,
          r: Math.random() * 1 + 0.5,
          layer: 'network',
          baseOpacity: Math.random() * 0.25 + 0.25,
          dx: p.x,
          dy: p.y,
        };
      });

      const depth: Particle[] = Array.from({ length: depthCount }, () => {
        const p = spawnPoint();
        return {
          ...p,
          vx: (Math.random() - 0.5) * 0.03,
          vy: (Math.random() - 0.5) * 0.03,
          r: Math.random() * 2.5 + 2,
          layer: 'depth',
          baseOpacity: Math.random() * 0.08 + 0.04,
          dx: p.x,
          dy: p.y,
        };
      });

      particles = [...dust, ...network, ...depth];
    };

    // Trail particles cluster around s=0 (the joint/glow point) and thin
    // out toward the arc's ends — bias toward 0 via the pow() exponent.
    const createTrailParticles = () => {
      const count = lightMode
        ? Math.round(TRAIL_COUNT * 0.4)
        : TRAIL_COUNT;

      trailParticles = Array.from({ length: count }, (_, i) => {
        const u = Math.random() * 2 - 1; // -1..1 uniform
        const s = Math.sign(u) * Math.pow(Math.abs(u), 2.4); // biased toward 0
        const arcVB = arcPoint(s);
        const canvasPt = mapViewBoxToCanvas(arcVB.x, arcVB.y, arcW, arcH);

        // small organic jitter so it reads as a scattered trail, not a
        // rigid line traced exactly over the arc
        const jitter = 22 * canvasScale();
        const x = canvasPt.x + (Math.random() - 0.5) * jitter;
        const y = canvasPt.y + (Math.random() - 0.5) * jitter;

        const proximity = 1 - Math.min(1, Math.abs(s)); // 1 at joint, 0 at ends
        const isBright = i < TRAIL_BRIGHT_COUNT;

        // color drifts from warm accent near the joint toward ivory further out
        const color = {
          r: IVORY.r + (TRAIL_ACCENT.r - IVORY.r) * proximity,
          g: IVORY.g + (TRAIL_ACCENT.g - IVORY.g) * proximity,
          b: IVORY.b + (TRAIL_ACCENT.b - IVORY.b) * proximity,
        };

        // squared random skews toward 0 — most particles drift a little,
        // a few sit almost still, per the spec's "some almost stationary"
        const driftAmp =
          Math.random() * Math.random() * (isBright ? 5 : 3) * canvasScale();

        return {
          x,
          y,
          s,
          r: isBright ? Math.random() * 1.2 + 1.4 : Math.random() * 0.7 + 0.3,
          opacity: isBright
            ? Math.random() * 0.2 + 0.55
            : Math.random() * 0.25 * proximity + 0.06,
          color,
          phase: Math.random() * Math.PI * 2,
          amp: driftAmp,
          freq: 0.0015 + Math.random() * 0.002, // very slow — tens of seconds per cycle
          reactMultiplier: isBright ? 1.15 : 0.85,
          dispX: 0,
          dispY: 0,
          // unsynchronized per the spec's node-speed note — some nodes lag
          // noticeably more than others rather than moving as one block
          lagEase: 0.02 + Math.random() * 0.035,
        };
      });
    };

    const drawTrail = (
      frameCount = 0,
      parallax = { x: 0, y: 0 },
      focusMultiplier = 1,
      satS = 0
    ) => {
      trailParticles.forEach((p) => {
        const drift = frameCount
          ? {
              x: Math.sin(frameCount * p.freq + p.phase) * p.amp,
              y: Math.cos(frameCount * p.freq * 0.8 + p.phase) * p.amp * 0.6,
            }
          : { x: 0, y: 0 };

        // Two-stage damping: `parallax` is already the environment's eased
        // offset (see trailParallax in step()); each particle then chases
        // *that* with its own slower, unsynchronized ease, so nodes visibly
        // lag behind the environment rather than scaling it instantaneously.
        const targetX = parallax.x * p.reactMultiplier;
        const targetY = parallax.y * p.reactMultiplier;
        p.dispX += (targetX - p.dispX) * p.lagEase;
        p.dispY += (targetY - p.dispY) * p.lagEase;

        const px = p.x + drift.x + p.dispX;
        const py = p.y + drift.y + p.dispY;

        // particles near the satellite wake up: brighter and a touch larger
        const ds = Math.abs(p.s - satS);
        const near =
          ds < SAT_TRAIL_BOOST_RANGE ? 1 - ds / SAT_TRAIL_BOOST_RANGE : 0;
        const boost = 1 + SAT_TRAIL_BOOST * near * near;
        const opacity = Math.min(1, p.opacity * focusMultiplier * boost);

        ctx.beginPath();
        ctx.fillStyle = `rgba(${p.color.r | 0},${p.color.g | 0},${p.color.b | 0},${opacity})`;
        ctx.arc(px, py, p.r * (1 + 0.3 * near), 0, Math.PI * 2);
        ctx.fill();
      });
    };

    const drawStatic = () => {
      ctx.clearRect(0, 0, width, height);
      particles.forEach((p) => {
        ctx.beginPath();
        ctx.fillStyle = `rgba(242,237,224,${p.baseOpacity})`;
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      });
      // reduced motion: the light rests at the joint (hero space). Redrawn
      // on scroll (see below) so it still leaves with the hero.
      readAnchor();
      ctx.save();
      ctx.translate(arcRect.left, arcRect.top);
      drawTrail(0, { x: 0, y: 0 }, 1, 0);
      drawSatellite(0);
      ctx.restore();
    };

    const step = () => {
      frame++;
      ctx.clearRect(0, 0, width, height);

      // where the hero is this frame — drives the scroll pan of the sky
      // and the offset of everything hero-locked (trail, orb, arc segment)
      readAnchor();
      const scrolled = Math.max(0, -arcRect.top);
      const heroVisible = arcRect.bottom > -60;
      // hop travel expressed as extra "scrolled" pixels for the deep layer,
      // so each layer's PAN_RATE scales it the same way it scales the pan
      const hopScroll = hopOffset(performance.now()) / PAN_RATE.depth;

      // settle toward quiet (or back) a little each frame
      quiet += (quietTarget - quiet) * QUIET_EASE;
      const starAlpha = 1 - (1 - QUIET_STAR_ALPHA) * quiet;

      // Ease the particle tint toward whichever headline word is hovered.
      const target = hoverModeRef.current === 'designer' ? DESIGNER_TINT : IVORY;
      tint.r += (target.r - tint.r) * TINT_LERP;
      tint.g += (target.g - tint.g) * TINT_LERP;
      tint.b += (target.b - tint.b) * TINT_LERP;

      // Damped cursor parallax for the trail layer — settles back to 0
      // when the cursor is off-canvas (mouse defaults to -9999,-9999).
      const cursorOnCanvas =
        mouse.x >= 0 && mouse.x <= width && mouse.y >= 0 && mouse.y <= height;
      const parallaxTargetX = cursorOnCanvas
        ? (mouse.x / width - 0.5) * TRAIL_PARALLAX_STRENGTH
        : 0;
      const parallaxTargetY = cursorOnCanvas
        ? (mouse.y / height - 0.5) * TRAIL_PARALLAX_STRENGTH
        : 0;
      trailParallax.x += (parallaxTargetX - trailParallax.x) * TRAIL_PARALLAX_EASE;
      trailParallax.y += (parallaxTargetY - trailParallax.y) * TRAIL_PARALLAX_EASE;

      // Ease the trail's opacity multiplier toward 1.5x while the hero's
      // visual half is hovered — the "focus state" from the orbital spec.
      const focusTarget = focusedRef.current ? TRAIL_FOCUS_TARGET : 1;
      trailFocus += (focusTarget - trailFocus) * TRAIL_FOCUS_EASE;

      particles.forEach((p) => {
        // gentle push away from the quiet zone
        const qx = QUIET_ZONE.xRatio * width;
        const qy = QUIET_ZONE.yRatio * height;
        const dqx = p.x - qx;
        const dqy = p.y - qy;
        const qDist = Math.hypot(dqx, dqy) || 1;
        const qRadius = QUIET_ZONE.radiusRatio * Math.max(width, height);
        if (qDist < qRadius) {
          const push = ((qRadius - qDist) / qRadius) * 0.02;
          p.vx += (dqx / qDist) * push;
          p.vy += (dqy / qDist) * push;
        }

        // drawn position: base drift plus the scroll pan for this depth
        // layer, wrapped so the field is seamless however far we pan
        p.dx = wrapX(p.x - (scrolled + hopScroll) * PAN_RATE[p.layer]);
        p.dy = p.y;

        // cursor field: a soft disturbance, not a chase — nudges velocity,
        // then damping brings particles back to their ambient drift.
        // Measured against the *drawn* position, which is what the cursor
        // is actually near.
        if (!lightMode) {
          const dx = p.dx - mouse.x;
          const dy = p.dy - mouse.y;
          const dist = Math.hypot(dx, dy) || 1;
          if (dist < CURSOR_RADIUS) {
            const strength =
              ((CURSOR_RADIUS - dist) / CURSOR_RADIUS) * CURSOR_FIELD_STRENGTH;
            p.vx += (dx / dist) * strength;
            p.vy += (dy / dist) * strength;
          }
        }

        p.vx *= DAMPING;
        p.vy *= DAMPING;

        p.x += p.vx;
        p.y += p.vy;

        if (p.x < -10) p.x = width + 10;
        if (p.x > width + 10) p.x = -10;
        if (p.y < -10) p.y = height + 10;
        if (p.y > height + 10) p.y = -10;

        ctx.beginPath();
        ctx.fillStyle = `rgba(${tint.r | 0},${tint.g | 0},${tint.b | 0},${p.baseOpacity * starAlpha})`;
        ctx.arc(p.dx, p.dy, p.r, 0, Math.PI * 2);
        ctx.fill();
      });

      // network layer: sparse, flickering connections (no permanent constellation).
      // Hovering "DEVELOPER" widens the link radius and raises the flicker
      // floor, so the network reads as noticeably more connected.
      const developerHover = hoverModeRef.current === 'developer';
      const linkDistance = developerHover ? DEVELOPER_LINK_DISTANCE : LINK_DISTANCE;
      // links fade out entirely as the sky quietens
      const flickerFloor = Math.min(0.999, (developerHover ? 0.35 : 0.55) + quiet * 0.45);
      const networkParticles = particles.filter((p) => p.layer === 'network');
      for (let i = 0; i < networkParticles.length; i++) {
        for (let j = i + 1; j < networkParticles.length; j++) {
          const a = networkParticles[i];
          const b = networkParticles[j];
          // drawn coords, so links never stretch across the pan wrap seam
          const dist = Math.hypot(a.dx - b.dx, a.dy - b.dy);
          if (dist < linkDistance) {
            // deterministic-ish flicker based on position + frame so links
            // fade in/out rather than being permanently drawn
            const flicker =
              (Math.sin(frame * 0.01 + a.x * 0.05 + b.y * 0.05) + 1) / 2;
            if (flicker > flickerFloor) {
              const range = 1 - flickerFloor;
              const opacity =
                (1 - dist / linkDistance) *
                (developerHover ? 0.16 : 0.1) *
                ((flicker - flickerFloor) / range);
              ctx.strokeStyle = `rgba(${tint.r | 0},${tint.g | 0},${tint.b | 0},${opacity})`;
              ctx.lineWidth = developerHover ? 0.75 : 0.5;
              ctx.beginPath();
              ctx.moveTo(a.dx, a.dy);
              ctx.lineTo(b.dx, b.dy);
              ctx.stroke();
            }
          }
        }
      }

      stepMeteors();

      // hero-locked layer: everything on the arc scrolls away with the hero
      if (!holdSat) stepSatellite(cursorOnCanvas && heroVisible);
      if (heroVisible) {
        ctx.save();
        ctx.translate(arcRect.left, arcRect.top);
        drawTrail(frame, trailParallax, trailFocus, sat.s);
        if (!holdSat) drawSatellite(sat.s, trailFocus);
        ctx.restore();
      }

      animationFrame = requestAnimationFrame(step);
    };

    const handleResize = () => {
      resize();
      createParticles();
      createTrailParticles();
      if (prefersReducedMotion) drawStatic();
    };

    const handleMouseMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouse.x = e.clientX - rect.left;
      mouse.y = e.clientY - rect.top;
    };

    const handleMouseLeave = () => {
      mouse.x = -9999;
      mouse.y = -9999;
    };

    // The satellite waits out the preloader: it rests, unseen, until the screen
    // starts to dissolve, then takes over exactly where the preloader's orb
    // stands (the event's detail is that orb's viewport position) and drifts
    // back along the arc from there.
    let holdSat = preloadPending();
    const releaseSat = (e?: Event) => {
      if (!holdSat) return;
      holdSat = false;
      const at = (e as CustomEvent<{ x: number; y: number } | undefined> | undefined)?.detail;
      if (at && arcSamples.length) {
        readAnchor();
        const lx = at.x - arcRect.left;
        const ly = at.y - arcRect.top;
        let best = arcSamples[0];
        let bestD = Infinity;
        for (const p of arcSamples) {
          const d = (p.x - lx) ** 2 + (p.y - ly) ** 2;
          if (d < bestD) {
            bestD = d;
            best = p;
          }
        }
        sat.s = best.s;
        sat.dir = best.s > 0 ? -1 : 1;
      }
      sat.vel = 0;
    };
    window.addEventListener('preload:done', releaseSat);
    const holdFallback = holdSat ? window.setTimeout(releaseSat, PRELOAD_MAX_MS + 2000) : 0;

    resize();
    createParticles();
    createTrailParticles();

    // reduced motion has no animation loop, so the hero-locked layer is
    // repainted on scroll (throttled to a frame) to keep it on the arc
    let staticRedraw = 0;
    const handleStaticScroll = () => {
      if (staticRedraw) return;
      staticRedraw = requestAnimationFrame(() => {
        staticRedraw = 0;
        drawStatic();
      });
    };

    if (prefersReducedMotion) {
      drawStatic();
      window.addEventListener('scroll', handleStaticScroll, { passive: true });
    } else {
      scheduleMeteor(true);
      if (!lightMode) {
        window.addEventListener('mousemove', handleMouseMove);
        window.addEventListener('mouseleave', handleMouseLeave);
      }
      window.addEventListener('section:change', handleSectionChange);
      animationFrame = requestAnimationFrame(step);
    }

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('preload:done', releaseSat);
      window.clearTimeout(holdFallback);
      window.removeEventListener('scroll', handleStaticScroll);
      window.removeEventListener('section:change', handleSectionChange);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseleave', handleMouseLeave);
      cancelAnimationFrame(animationFrame);
      cancelAnimationFrame(staticRedraw);
    };
  }, []);

  // Fixed, not absolute: the sky sits behind the whole homepage and pans
  // with scroll; the hero content and later sections paint over it.
  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 h-full w-full"
      aria-hidden="true"
    />
  );
}