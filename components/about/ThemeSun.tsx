'use client';

import { useEffect, useRef, useState } from 'react';
import { SKIN_KEY } from '@/components/about/AboutSkin';

/**
 * The sun in the portrait's corner: the way to swap the About page between
 * its day (cream) and night (moss sky) skins. A real button — focusable,
 * labelled, aria-pressed — that wipes the page in a circle growing from the
 * sun, using View Transitions. No View Transitions, or reduced motion: it
 * just switches. A second tap during a wipe finishes the first and starts
 * the new one (the last tap always wins). The choice is remembered
 * (AboutSkin and app/about/layout.tsx read it back). The sun gives one slow
 * pulse after 6 s as a hint, on a first visit only.
 */
type Skin = 'day' | 'night';
type Wipe = { ready: Promise<void>; finished: Promise<void>; skipTransition: () => void };
type Doc = Document & { startViewTransition?: (update: () => void) => Wipe };

const THEME_COLOR: Record<Skin, string> = { day: '#E8E1D2', night: '#0F1D18' };

export default function ThemeSun() {
  const btnRef = useRef<HTMLButtonElement | null>(null);
  const wanted = useRef<Skin>('day');
  const wipe = useRef<Wipe | null>(null);
  const meta = useRef<{ el: HTMLMetaElement; prev: string | null; made: boolean } | null>(null);
  const [night, setNight] = useState(false);
  const [hint, setHint] = useState(false);

  const paintBrowserBar = (skin: Skin) => {
    if (!meta.current) {
      let el = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
      const made = !el;
      if (!el) {
        el = document.createElement('meta');
        el.name = 'theme-color';
        document.head.appendChild(el);
      }
      meta.current = { el, prev: made ? null : el.content, made };
    }
    meta.current.el.content = THEME_COLOR[skin];
  };

  const apply = (skin: Skin) => {
    const html = document.documentElement;
    if (skin === 'night') html.dataset.skin = 'night';
    else delete html.dataset.skin;
    try {
      localStorage.setItem(SKIN_KEY, skin);
    } catch {
      /* private mode: it just will not be remembered */
    }
    paintBrowserBar(skin);
    setNight(skin === 'night');
  };

  useEffect(() => {
    wanted.current = document.documentElement.dataset.skin === 'night' ? 'night' : 'day';
    setNight(wanted.current === 'night');
    try {
      setHint(localStorage.getItem(SKIN_KEY) === null);
    } catch {
      setHint(false);
    }
    if (wanted.current === 'night') paintBrowserBar('night');
    return () => {
      wipe.current?.skipTransition();
      const m = meta.current;
      if (m) {
        if (m.made) m.el.remove();
        else if (m.prev !== null) m.el.content = m.prev;
        meta.current = null;
      }
      document.documentElement.classList.remove('skin-wipe');
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggle = () => {
    const next: Skin = wanted.current === 'night' ? 'day' : 'night';
    wanted.current = next;
    setHint(false);
    wipe.current?.skipTransition(); // a second tap finishes the first wipe
    const doc = document as Doc;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!doc.startViewTransition || reduced || !btnRef.current) {
      apply(next);
      return;
    }
    const r = btnRef.current.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    const reach = Math.hypot(Math.max(cx, window.innerWidth - cx), Math.max(cy, window.innerHeight - cy));
    const html = document.documentElement;
    html.classList.add('skin-wipe');
    const vt = doc.startViewTransition(() => apply(next));
    wipe.current = vt;
    vt.ready
      .then(() => {
        html.animate(
          { clipPath: [`circle(0px at ${cx}px ${cy}px)`, `circle(${reach}px at ${cx}px ${cy}px)`] },
          { duration: 900, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', pseudoElement: '::view-transition-new(root)' }
        );
      })
      .catch(() => {});
    vt.finished
      .catch(() => {})
      .then(() => {
        if (wipe.current === vt) {
          wipe.current = null;
          html.classList.remove('skin-wipe');
        }
      });
  };

  return (
    <button
      ref={btnRef}
      type="button"
      onClick={toggle}
      aria-pressed={night}
      aria-label="Night sky"
      title={night ? 'Back to daylight' : 'Switch to the night sky'}
      className={`sun-btn ${hint ? 'sun-hint' : ''}`}
    >
      <span aria-hidden="true" className="sun-ring" />
      <span aria-hidden="true" className="sun-core" />
    </button>
  );
}
