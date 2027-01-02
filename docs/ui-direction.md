# UI direction

- Look: bold "hard court" health coach adapted from sweatinel.netlify.app, recoloured in dark blues. Dark only; no light mode, no theme toggle, no sign-in.
- Type: one family only: Archivo (variable weight and width axis) from `next/font/google`. Headings use weight 800, width 118%, tight tracking, line-height 1.0–1.05. Body 17px. Buttons bold. No serif, no monospace. Sentence case everywhere; no `text-transform: uppercase`.
- Tokens live in `src/app/globals.css` `:root` and are the only colours allowed:
  - Dark blue court: bg `#050b18`, bg-2 `#081226`, arena `#0a1a3b`, arena-2 `#0e2450`, band `#15379a`, band-2 `#1d45b8`, tint `#0b1a37`, surface `#0b1933`, surface-2 `#112549`, line `#1c3361`, line-2 `#2d4f90`.
  - Text: ink `#f3f7ff`, body `#c6d5f2`, mute `#93a8cf`, faint `#667ea9`.
  - One highlight (the "ball", ice blue): accent `#8bbcff`, accent-strong `#b9d8ff`, accent-ink `#061430`, accent-soft `rgba(139,188,255,.13)`, accent-line `rgba(139,188,255,.4)`, focus `#bfdcff`.
  - Fix colour only (retry and attention): warn `#ff7a2f`, warn-text `#ffa66e`, soft and line.
  - Red only for errors, delete and the emergency sentence: danger `#ff414f`, danger-text `#ff8a92`, soft and line.
  - Illustration only: `--skin #d6bfa3`, `--device-deep #2452c4`.
- Rule: accent means go/pass/active/live and primary pill actions; warn means retry/attention; danger means error/emergency/delete. No gradients, glows, dot grids or glass panels. Flat surfaces separated by hairlines and tone.
- Shape: radii 10 / 14 / 18 plus full pills for buttons, chips and header actions. Primary buttons are solid accent pills with `--accent-ink` text; secondary buttons are 2px outlined pills (`--ink`); quiet actions are underlined text. The camera and hero panels are blue fields (`--band`) inside a 4px `--ink` ring (`.viewfinder`). Cards are `--surface` with `--line`; ruler cards use a 4px top rule in `--ink`.
- Bands: full-bleed colour bands. Arena (deep navy) holds the header, hero and closing CTA. Band (royal blue) holds the six-step staircase (`.stairs`: heavy numbers, white top/left rules, first step in ink). Paper (`--bg`) holds the "How it works" rows and checks. `--bg-2` holds safety. No scroll-jacking.
- Home: static two-column hero (copy plus the blue court illustration panel), the six-step blue staircase band, static three-row story (blue square illustration tiles), checks as two 4px-rule columns, safety notice, CTA with ring panel, footer. Section labels are short bold eyebrows ("01 · How it works", "02 · Six steps", "03 · What it checks", "04 · Safety").
- Practice screens: flow unchanged. Verdict words stay Pass / Retry / Not checked / You check this. The arena top band holds the Exit pill, the step rail, the instruction and the status chip; the paper below holds the viewfinder (or guided bar), the demonstration on a blue tile, strips, verdict card and pill actions. Labels are sentence-case sans; numbers use tabular figures.
- Safety: `SAFETY_TEXT` stays visible word for word; emergency sentence in `--danger-text`.
- Copy: keep it short. One instruction per screen where possible. The four limits live once in `src/content/steps.ts`; do not repeat lists across sections. No helper lines that repeat a button, chip or heading. Sentence case, honest limits, one fix per try, UK spelling, no scores or shaming, "your child", "parent or carer".
