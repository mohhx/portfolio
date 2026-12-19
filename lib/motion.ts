// Shared motion tokens. Exits run at about EXIT_RATIO of their entrance.
export const EASE = { signature: 'expo.out', soft: 'power4.out' } as const;
export const DUR = { micro: 0.2, reveal: 0.8, signature: 1.2 } as const;
export const STAGGER = 0.06;
export const STAGGER_TOUCH = 0.04;
export const STAGGER_CAP = 0.5;
export const EXIT_RATIO = 0.7;
export const FONT_WAIT_MS = 1000;
export const FAILSAFE_MS = 4000;
/** PageTransition fires this as the travelling label lands */
export const TRANSITION_SETTLED = 'transition:settled';
