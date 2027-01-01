# UI direction

- Source brief: `HackTheCure-UI-Finish-Prompt.md` sections 6-7; reference notes in `HackTheCure-UI-Direction.md`.
- Direction: a calm measuring instrument. Light paper, ink type, hairlines, one state colour at a time. Cards only where a block needs a surface.
- Fonts: Instrument Sans for headings (display), Atkinson Hyperlegible for body and controls, weights 400 and 700. No italic, no uppercase tracking.
- Colour tokens live in `src/app/globals.css` `:root` and are the only colours allowed:
  - paper `#f4f6f1`, card `#ffffff`, ink `#13211c`, body `#31443e`, muted `#54685f`
  - line `#d7e0d8`, line-strong `#6e8479`
  - pass `#14654a`, pass-soft `#dcefe4`
  - retry `#8a5300`, retry-ink `#6f4300`, retry-soft `#fbefd2`
  - error `#8e2333`, error-soft `#f9e5e8`, emergency `#b3141f`, focus `#2d3fb8`
  - pass-bright `#86d3ad` (accent text on ink), paper-deep `#e9ede4` (track fills)
- Rule: no colour outside that table. Use tokens in components, never raw hex values. If a pair fails contrast, pick another pair from the table, do not invent a colour.
- Focus: 3px solid `--focus`, 3px offset, 8px radius, `outline` only.
- Shape: 48px minimum targets, pill buttons and chips, hairline borders, 16px cards, soft card shadows (`--shadow-card`, `--shadow-lift`). Dark ink bands (`bg-ink`) hold the Home hero, the Setup viewfinder, and the guided-mode bar. No gradients, blur, dark mode, purple, emoji, or icon packs.
- Motion: 180ms ease-out swaps, 240ms for slow changes, linear timers. Reduced motion removes non-timer motion; the ring and timer keep moving.
- Copy: sentence case, honest limits, one fix per try. Safety text (`SAFETY_TEXT`) is always visible, word for word.
- Layout: Home 1120px frame; Setup and Practice 480px column (520 with gutters); Review and Notes 680px.
