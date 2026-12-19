# Launch checklist

Everything the site needs before it goes live, in order. Tick as you go.

## Before `next build`
- [ ] **Domain** — set `SITE.url` in `lib/site.ts` to the real one (`https://…`, no trailing slash). It drives the share cards, canonical links, `sitemap.xml` and `robots.txt`. Until it's set they all point at `https://moh.example`.
- [ ] **Screenshots** — `public/works/<slug>/01.webp …` and `screens: [...]` in `lib/works.ts` for 02–04. The first is the frame on the stage and the case page; the rest make the gallery. Browser shots 1440×933 (540/350); phone shots 390×844.
- [ ] **Write-ups** — the `case:` blocks in `lib/works.ts` are drafts written from the live sites. Rewrite them in your own words.
- [ ] **About** — `lib/about.ts`: the story, the stops, the closing line. Add a stop any time; the chart spaces them.
- [ ] **Stacks** — `stack` per project in `lib/works.ts` (the forgotten ones, when they come back).
- [ ] **WhatsApp** — `lib/contact.ts` assumes +234. Check the number.

## Check in the browser
- [ ] `/` — all four rooms, the indicator ladder, the MENU, the sky hop on travel.
- [ ] `/works`, `/works/<slug>` ×4, `/about`, `/contact`, a bad URL (404).
- [ ] `/opengraph-image` — the share card renders with Fraunces (if it shows a system serif, the build couldn't reach Google Fonts; it still works).
- [ ] `/sitemap.xml` and `/robots.txt` list the real domain.
- [ ] Phone: the four rooms as slides; the MENU plate; the works chart; tap-to-chart on 02.
- [ ] Reduced motion on (OS setting): nothing jumps, everything readable.
- [ ] Keyboard only: Tab through the homepage; the accent focus ring shows; Esc closes the MENU and the ladder.

## Centrides, at launch
- [ ] In `lib/works.ts`: delete `sealed`, write `summary` and `case`, set `year`, `stack`, `url`, add `mock` and/or `screens`, restore the callout labels (`Scooter rental` etc.) and `markName`.
- [ ] In `lib/about.ts`: the 2026 stop's line.

## After deploy
- [ ] Share a link in WhatsApp / X once to see the card.
- [ ] Submit `sitemap.xml` in Google Search Console.
