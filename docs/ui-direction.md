# UI direction

- Look: calm, warm-clinical health coach for parents and children. Dark only; no light mode, no theme toggle.
- Type: two families only. Instrument Serif (400 + italic) for headings and one italic accent phrase; Geist (400–600) for all body, UI, numbers and labels. No monospace font in the UI.
- Case: sentence case everywhere. No `text-transform: uppercase` and no wide-tracked all-caps labels.
- Tokens live in `src/app/globals.css` `:root` and are the only colours allowed:
  - Ink base: bg `#0a0e11`, bg-2 `#0d1317`, surface `#121a1f`, surface-2 `#172128`, line `#22303a`, line-2 `#32444f`, ink `#eff3f3`, body `#c7d1d4`, mute `#94a3ab`, faint `#667780`.
  - One accent (sea-glass teal): accent `#5fd2c6`, accent-strong `#8ae7dd`, accent-ink `#05211e`, accent-soft `rgba(95,210,198,.12)`, accent-line `rgba(95,210,198,.36)`, focus `#a1efe7`.
  - Status only: warn (amber) for retry and attention `#e3a13c` / `#f1be6c` / soft / line; danger (red) for errors, delete and the emergency sentence `#e25558` / `#f58b8d` / soft / line.
  - Illustration only: `--skin #d6bfa3`, `--teal-deep #2c8c82`.
- Rule: accent means go/pass/active/live, warn means retry/attention, danger means error/emergency/delete only. No gradients, glows, dot grids or glass panels; the sticky header is the only translucent surface.
- Shape: one radius scale (`--radius-s 8px`, `--radius-m 14px`, `--radius-l 20px`) plus full pills for chips, tracks and switches. Flat surfaces separated by hairlines and tone; no card shadows.
- Motion: `--ease-out cubic-bezier(.16,1,.3,1)` and `--ease-inout cubic-bezier(.65,0,.35,1)`; 160ms hovers, 240ms step enter, 600ms Home `Reveal`. Reduced motion removes reveals, scan bar and transitions.
- Home: static two-column hero (copy plus a flat inhaler illustration panel), static three-row story (no pinned scroll, no canvas), then sections 01 Checks, 02 Steps, 03 Safety. No scroll-jacking.
- Practice screens: flow unchanged. Verdict words stay Pass / Retry / Not checked / You check this. Labels are sentence-case sans; numbers use tabular figures.
- Safety: `SAFETY_TEXT` stays visible word for word; emergency sentence in `--danger-text`.
- Copy: keep it short. One instruction per screen where possible. The four limits live once in `src/content/steps.ts`; do not repeat lists across sections. No helper lines that repeat a button, chip or heading. Sentence case, honest limits, one fix per try, UK spelling, no scores or shaming, "your child", "parent or carer".
