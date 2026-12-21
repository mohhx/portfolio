'use client';

import { useLayoutEffect } from 'react';

/**
 * The About page's skin. Day (cream) is the default; night is set on <html>
 * as data-skin="night" so the chrome outside <main> follows it. The choice
 * lives in localStorage (the sun toggle will write it); app/about/layout.tsx
 * applies it before first paint on a hard load, this applies it on arrival
 * by client navigation, and leaving the page puts the day colours back.
 */
export const SKIN_KEY = 'moh:about-skin';

export default function AboutSkin() {
  useLayoutEffect(() => {
    const html = document.documentElement;
    try {
      if (localStorage.getItem(SKIN_KEY) === 'night') html.dataset.skin = 'night';
    } catch {
      /* private mode: day it is */
    }
    return () => {
      delete html.dataset.skin;
    };
  }, []);
  return null;
}
