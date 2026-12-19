'use client';

import { useEffect, useState } from 'react';

// The hero label says "WAT" (West Africa Time, UTC+1, no daylight saving),
// so the time is pinned to that zone instead of the visitor's own clock.
// 24-hour, so it reads "14:35" next to the label without an AM/PM suffix.
const formatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Africa/Lagos',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

export function useLocalTime(): string {
  // empty on the server and the first client render, so the two match
  // (no hydration warning); it fills in as soon as the page mounts
  const [time, setTime] = useState('');

  useEffect(() => {
    let timeout: ReturnType<typeof setTimeout>;

    // tick on the minute boundary, so the display never lags the real
    // time by up to a polling interval
    const tick = () => {
      const now = new Date();
      setTime(formatter.format(now));
      const untilNextMinute = 60000 - (now.getSeconds() * 1000 + now.getMilliseconds());
      timeout = setTimeout(tick, untilNextMinute + 50);
    };

    tick();
    return () => clearTimeout(timeout);
  }, []);

  return time;
}