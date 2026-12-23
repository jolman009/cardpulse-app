# Landing page redesign: "The Scan Bench"

## Direction

The current page is a plain column of text boxes. The new one behaves like the product: the page itself looks like a card being scanned, read and valued. It keeps the CardPulse identity (dark neon grid, Space Grotesk with IBM Plex Mono, mint for value and actions, cyan for live, scan and AI cues) and works in both light and dark mode.

One idea carries the page: a card sits on a "scan bench", a cyan line sweeps it, and the readout fills in beside it. Everything below continues that instrument-panel feel instead of repeating identical boxes.

```text
+--------------------------------------------------+
| logo                         Connect   Sign in   |
+--------------------------------------------------+
| KNOW WHAT EVERY        |    [ tilted card stack ]|
| CARD YOU OWN IS        |    cyan scan sweep      |
| WORTH.                 |    readout: player,     |
| [Start your vault]     |    year, set, AI est.   |
+--------------------------------------------------+
| ticker: sports  ·  scan  ·  pre-grade  ·  eBay   |
+--------------------------------------------------+
| 01 Scan  -> 02 Confirm -> 03 Track               |
| (pinned panel that changes as you scroll)        |
+--------------------------------------------------+
| bento grid: big Pre-grade tile, Advisor, eBay,   |
| Binders, Value history chart, Trade Desk, Share  |
+--------------------------------------------------+
| Straight talk  (large statement, three rules)    |
+--------------------------------------------------+
| Questions            |  Closing call to action   |
+--------------------------------------------------+
```

## Sections

1. **Header** – the existing horizontal lockup, a quiet link to Connect an assistant, and Sign in. It turns into a slim blurred bar once you scroll.
2. **Hero** – oversized headline with "worth." in mint, the same promise and button as today. Beside it (below it on phones) a fanned stack of three cards that tilts gently with the pointer; a cyan line sweeps the top card and a readout fills in line by line: player, year, set, then a value labeled "AI estimate". A soft mint and cyan glow sits behind the stack.
3. **Ticker strip** – a slow, single-line band of supported sports and what the app does. It pauses on hover and stays still for visitors who turn motion off.
4. **How it works** – three steps (Scan, Confirm, Track) shown as one pinned panel on larger screens: the left side lists the steps, the right side swaps a small mock screen as you scroll. On phones it becomes three stacked panels.
5. **What's inside** – an uneven "bento" grid instead of six equal boxes. Pre-grade check gets the large tile with a mock centering, corners, edges and surface gauge. Value history gets a small drawn chart. Trade Desk and Showcase are added, since they exist now and the page doesn't mention them.
6. **Straight talk** – kept, and made the loudest quiet moment of the page: a large statement with the three honesty rules, word for word in meaning.
7. **Questions and closing** – the four questions as an accordion, then a full-width closing panel with the grid fading into the glow and the "Open your vault" button.

## Rules I will keep

- Every figure in a mock is marked "Sample", and values are labeled AI estimate or eBay asking price, never sold prices. No "Authenticated" badge anywhere.
- The cards shown are the made-up ones already created for the store screenshots, so no real collector's cards and no real players appear.
- Signed-in visitors are still sent straight to Home; page title, description and sharing text stay as they are.
- Colors come only from the existing theme, plus a few new named effects (glow, glass panel, scan line).
- Motion is light, starts only when a section scrolls into view, and is switched off for visitors who prefer reduced motion. No new animation library.
- Text stays readable at 320px wide and the buttons stay thumb-sized.

## Open point

The page currently says "Works in your phone's browser. No app store download." With the Android and iPhone apps on the way, I will change this to "Works in your phone's browser" and leave store mentions out until the apps are live. Say so if you'd rather keep the original line or add "Apps coming soon".

## Technical details

- `src/routes/index.tsx`: rebuilt as a thin page that composes section components; keeps the `head()` block and the session redirect.
- New `src/components/landing/` folder: `hero-scan.tsx` (card stack, sweep, readout), `ticker.tsx`, `steps.tsx`, `bento.tsx`, `straight-talk.tsx`, `faq.tsx`, `closing.tsx`, and a small `use-in-view.ts` hook (IntersectionObserver) for reveal-on-scroll.
- `src/styles.css`: new utilities and keyframes (`glow-field`, `glass`, `marquee`, `readout-in`, card float), all built from existing tokens with `color-mix`, wrapped in `prefers-reduced-motion` guards. Scroll-pinned steps use CSS `position: sticky`; scroll-driven animation is used only as a progressive enhancement behind `@supports (animation-timeline: view())`.
- Pointer tilt is a small `pointermove` handler writing CSS variables, added in an effect so nothing browser-only runs on the server.
- Hero cards reuse three of the existing sample card CDN images with explicit width, height and eager loading for the top card so the layout doesn't jump.
- Checks: build log, then Playwright at 390px and 1280px in light and dark mode, with reduced motion on and off, confirming no horizontal overflow, readable contrast and no console errors.

## Optional ideas

- A short looping video of a real scan in the hero instead of the animated mock.
- A share image made from the new hero for link previews.
