# UI direction

- Source brief: `HackTheCure-UI-Dark-Prompt.md` (AfterShock look: black page, teal primary, red warning/emergency, amber retry). Dark only; no light mode, no theme toggle.
- Structure and type follow AfterShock: sticky dark glass nav, one big rounded hero panel with a flat inline SVG illustration and glass status bubbles, mono eyebrow labels, numbered sections (`01 — What it checks`, `02 — How a try works`, `03 — Limits and safety`), hairline ruled tables, big mono numbers, rectangle buttons.
- Fonts: Geist (400–700) for everything; Geist Mono (400–500) for numbers, labels, eyebrows, table cells, step counters, ring value; STIX Two Text italic for at most one editorial `one clear fix` on Home.
- Colour tokens live in `src/app/globals.css` `:root` and are the only colours allowed (dark table in prompt 3.1):
  - bg `#070a0a`, bg-2 `#0b1010`, surface `#101616`, box `#131a1a`, line `#223030`, line2 `#334747`
  - ink `#eaf2ee`, body `#c3d2cc`, mute `#93a69e`, faint `#5c706a`
  - teal `#2ed3c2`, teal-bright `#6ff3e3`, teal-ink `#04211e`, teal-bg `rgba(46,211,194,.12)`, teal-line `rgba(46,211,194,.38)`
  - red `#ff4d4f`, red-text `#ff7a7b`, red-bg `rgba(255,77,79,.14)`
  - amber `#fbb315`, amber-text `#f7c64b`, amber-bg `rgba(251,179,21,.14)`
  - focus `#8cf8ea`
- Rule: no colour outside that table. Teal means go/pass/active/live, amber means retry/attention, red means error/emergency/delete only. No purple, no cream, no white background, no random gradients; the only gradient is the hero panel `linear-gradient(180deg, #0D1414 0%, #070A0A 100%)` plus low-alpha teal radial glows.
- Shape: buttons and inputs 8px radius (rectangle, not pill), cards 14–18px, panels 20–24px, chips 6px, hairlines 1px; depth from borders and lighter surfaces. Glass (`backdrop-blur`) only on the sticky nav and the two hero bubbles. No soft shadows; only the hero/viewfinder glow is allowed.
- Motion: Home sections only use `Reveal` (IntersectionObserver, 500ms `cubic-bezier(.16,1,.3,1)`); 150ms colour/border hovers; timers/ring stay linear with no CSS animation; reduced motion removes reveals, pulsing, and indeterminate bars.
- Illustration values: step drawings use tokens plus the prompt 4.10 dark illustration values (`#1F8578` deep teal, `#C9B79C` skin); canvas fallbacks in `CameraStage` use the same token values.
- Copy: sentence case, honest limits, one fix per try, written for parents and children. The child does the six steps; the parent or carer sits beside them, reads the result, and picks one clear fix for the next try. Calm, warm, concrete, adult-to-adult for the parent, with short direct commands for the child; never childish (no baby talk, exclamation marks, mascots or cartoons), never medical advice. UK spelling ("practise" verb, "practice" noun). Say "your child", "your child's", "parent or carer"; avoid "kids". One parent helper line per screen. All fixed strings, thresholds, limits and verdict words stay word for word. `SAFETY_TEXT` is always visible, word for word, with the emergency sentence in `--red-text`.
- Layout: 1200px max frame (Home, Notes 900px); Setup grid `1fr 480px`; Practice 560px single column; Review 720px.
