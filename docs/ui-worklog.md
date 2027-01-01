# Inhaler Coach — UI Work Log

Branch: `ui/screens`. Long run per `HackTheCure-UI-Finish-Prompt.md`.

## Repo facts I confirmed

- Phase flow: `landing -> setup -> practice -> review`, held in `src/components/InhalerCoach.tsx` (single route `/`). `/dev/replay` exists as a dev route (`src/app/dev/replay/page.tsx`). There is no `/notes` route yet.
- Screens and props: `LandingScreen({ onStart })`; `SetupScreen({ live, onStart, onGuided, onBack, autoStartPractice, retryNote })`; `PracticeScreen({ mode, live, initialStep, initialResults, onFinish, onExit })`; `ReviewScreen({ mode, micUsed, results, attemptId, onTryAgain, onHome })`.
- `useLiveEngine()` returns `{ videoRef, status, error, loadingLabel, micWanted, toggleMic, recalibrateAudio, start, stop, snapshot, quality, audio, subscribe, getSnapshot, resetAudioTracking, now }`. `InhalerCoach` owns the hook instance and passes `live` down. Do not edit it unless presentation-only.
- Safety notice: `SAFETY_TEXT` exported from `src/components/SafetyNotice.tsx`; currently shown on Landing, Setup (before Start camera), Review — but inside a closed `<details>` "Full safety notice" on all three. R5 requires it visible, word for word.
- Review labels mapped in `ReviewScreen.tsx` `STATUS_META`: Seen, Needs practice, Not checked, You checked. `StatusBadge` renders them.
- Live engine reaches UI through `subscribe` inside `PracticeScreen` (rules evaluators fed by live snapshots), `StepRail`, `CameraStage`, `TimelineStrip`, `TimerRing`. Guided mode never calls `getUserMedia`.
- Step content: `STEPS` and `LABEL_NOTE` in `src/content/steps.ts`. Thresholds: `src/config/coach.ts` (`CAMERA_CHECKED_STEPS = [0,2,3,4]`). Types: `StepResult`, `ReviewStatus`, `StepOutcome`, `AttemptRecord` in `src/lib/types.ts`.
- History: `src/lib/history.ts`, key `inhaler-coach.history.v1`, limit 5.

## Baseline (Pass A, recorded before any edit)

- `git branch`: `ui/screens`. `git status --short`: clean.
- `npm run typecheck` — pass (exit 0).
- `npm run lint` — pass (exit 0, no warnings).
- `npm test` — pass: 22 tests, 0 fail.
- `npm run build` — pass (Next.js 16.4.6, static `/`, `/_not-found`, `/dev/replay`).
- Dev server: `npx next dev --hostname 127.0.0.1 --port 3000` — Ready, `curl /` = 200.

## Before screenshots

Saved in `/tmp/inhaler-ui-shots/before/` (18 PNGs, 390px and 1280px):
01-landing, 02-setup, 03-practice-step1 through 08-practice-step6-aftercare, 09-review.
Walked in guided mode through all 6 steps to Review. Console events captured via CDP: `[]` (no errors or warnings). Notes page did not exist.

What the current UI does well (keep):
- Guided mode flow works end to end with timers, demos, self-check, and Review.
- Setup has the four checks, stable-state hold, mic toggle, spacer marked Later, guided-mode fallback.
- StepRail, demo animations, verdict live region, TimelineStrip on a failed Press & breathe, review trend + Clear history, safety notice present on three screens.

## Edit map (old tokens, font, classes)

- `src/app/layout.tsx`: `Geist` import + variable, `themeColor: "#080a09"`, `font-sans` body class.
- `src/app/globals.css`: all old `--color-*` tokens (dark), `--font-geist`, `font-weight: 500/600`, `.btn-primary`/`.btn-amber`/`.btn-ghost`/`.btn-quiet`, `.card`, focus ring `2px var(--color-brand)`, selection rgba green.
- Hardcoded old hex outside CSS: `CameraStage.tsx` (`#8ee394`, `#f0b35e`, `#f2f4f1`, `Geist` canvas font), `Brand.tsx` (`#8ee394`, `#f3f5f2`), `DevReplay.tsx` (`accent-[#8ee394]`), `illustration.ts` (17 old RGB values used by `StepDemo.tsx`), `StepDemo.tsx` (`#ffffff` water highlights).
- `Icons.tsx` imports: `LandingScreen` (ArrowRight, Clock, EyeOff, Inhaler, Lock), `SetupScreen` (Alert, ArrowLeft, ArrowRight, Camera, Check, Inhaler, Lock, Mic, MicOff, Sound, Sun, UserFrame), `PracticeScreen` (Alert, ArrowRight, Check, Clock, EyeOff, Info, Mic, MicOff, RotateCcw), `ReviewScreen` (Alert, ArrowRight, Check, Info, Lock, RotateCcw), `SafetyNotice` (ShieldCheck), `StepRail` (Check).
- `rounded-[...]` arbitrary radii in: SafetyNotice, TimelineStrip, SetupScreen (~10), StepRail/PracticeScreen (~10), CameraStage none, LandingScreen (~6), ReviewScreen (~8), DevReplay (~7).
- `shadow`: no hits in `src/` (no box-shadows currently).
- `tracking-[negative]` on headings across Landing, Setup, Practice, Review, TimerRing, SafetyNotice, Brand, DevReplay (against the new type rules).
- `font-medium` (500) / `font-semibold` (600) used widely; Atkinson has 400 and 700 only.

## Ban-list hits in `src/` (section 6.7)

- Dark theme / old tokens: `globals.css`, `layout.tsx` themeColor.
- Pill badge above h1: `LandingScreen.tsx` line 39 (`Press-and-breathe inhaler practice` + `BrandMark`).
- Two buttons in the hero: `LandingScreen.tsx` (`Start practice` + `See how it works` ghost button).
- Identical card grid of 4 checks + 6 demo cards: `LandingScreen.tsx`.
- `Uppercase`/tracked eyebrows: none found. `dark:`/`prefers-color-scheme: dark`: none.
- Gradients / blur / backdrop-filter: none found.
- Icon pack: custom `Icons.tsx` only (must reduce to at most 3 glyphs: eye, sound wave, hand/stop).
- Emoji: none. Filler words (`supercharge`, `seamless`, ...): none in UI copy. Only `transform` CSS class hit.
- Collapsed safety text: `SafetyNotice.tsx` uses `<details>` — must become visible full text (R5).
- Landing tagline headline uses two-tone `text-ink-faint` ("Fix the step.") — new spec wants ink, second sentence muted/body.
- Review `TimerRing` summary shows `6/6 steps` ring — spec wants `Camera checks passed: X of 4` without a score ring.
- Practice verdict words are `Got it` / `Try again` / `Not checked` / `You checked` — spec wants PASS / TRY AGAIN / NOT CHECKED / YOU CHECKED display words (review labels stay Seen/Needs practice/Not checked/You checked).
- No measurement strip; `TimelineStrip` is a miss-only press/breath strip (to be rebuilt as two-lane 6.5 design).
- No `/notes` page.

## Features to keep (regression list owners)

1. Landing Start->Setup; Exit/End practice stops `live.stop()`. `InhalerCoach.tsx`, `LandingScreen.tsx`, `PracticeScreen.tsx`.
2. Setup choices, checks, stable hold, guided fallback, camera-denied. `SetupScreen.tsx`.
3. Guided mode never calls `getUserMedia`. `PracticeScreen.tsx`, `useLiveEngine.ts` (unchanged).
4. Camera pipeline unchanged. `lib/vision`, `lib/audio`, `hooks/useLiveEngine.ts`, `PracticeScreen.tsx`, `CameraStage.tsx`.
5. Metrics come from engine. `PracticeScreen.tsx`, `ReviewScreen.tsx`, `TimelineStrip.tsx`, `TimerRing.tsx`.
6. Step 0 opt-out, self-check 1/5, hold 10/5, press ±0.5s, breath 3s. `PracticeScreen.tsx`, `content/steps.ts` (read only), `config/coach.ts` (read only).
7. Camera overlays. `CameraStage.tsx`.
8. Auto-advance 1100ms hold. `PracticeScreen.tsx` (`COACH_CONFIG.ui.autoAdvanceMs`).
9. TimelineStrip on miss. `TimelineStrip.tsx`, `PracticeScreen.tsx`.
10. Review Try again / See correct steps / Clear history / trend / `Camera checks passed: X of 4`. `ReviewScreen.tsx`, `lib/history.ts`.
11. Safety notice on 3 screens. `SafetyNotice.tsx`, `LandingScreen.tsx`, `SetupScreen.tsx`, `ReviewScreen.tsx`.
12. `LABEL_NOTE` on Practice. `PracticeScreen.tsx`, `content/steps.ts`.
13. Mic off -> timers + self-check, chip You check this. `PracticeScreen.tsx`.
14. ONNX missing -> hand guide continues. `lib/vision/detector.ts`, `useLiveEngine.ts` (unchanged).
15. No network other than local `/public`. No new localStorage key.
16. `SAFETY_TEXT` export name kept. `/dev/replay` loads in dev. `SafetyNotice.tsx`, `DevReplay.tsx`.

## Plan (10 lines, after design review against this file)

1. `src/app/globals.css`: replace with light tokens (6.2), Atkinson via `--font-atkinson`, focus 3px `--focus`, base sizes, remove all dark tokens and old `.btn` colours.
2. `src/app/layout.tsx`: load Atkinson Hyperlegible with Public Sans fallback, `lang="en"`, paper themeColor, remove Geist.
3. New primitives: `src/components/ui/Button.tsx`, `Chip.tsx`, `VerdictBlock.tsx`, `icons.tsx` (3 glyphs max), `Header.tsx`; rework `SafetyNotice.tsx` to show full `SAFETY_TEXT` visible and keep the export.
4. `src/components/LandingScreen.tsx`: plain masthead, ink headline, one primary button, step-mark row, checks/limits two columns, full safety block, one-line footer.
5. `src/app/notes/page.tsx`: static Notes page from section 7.5 using `STEPS` and `SAFETY_TEXT`.
6. `src/components/SetupScreen.tsx`: title `Setup check`, two permission rows, checks list, one-fix block, guided link, safety notice visible before Start camera.
7. `src/components/PracticeScreen.tsx` + `StepRail.tsx`, `CameraStage.tsx`, `StepDemo.tsx`, `TimerRing.tsx`, `TimelineStrip.tsx`: 480px flow column, rail, instruction h1 + status chip, stage/placeholder, demo, measurement strip (6.5), verdict block, one primary button; re-colour overlays and demos to tokens.
8. `src/components/ReviewScreen.tsx`: headline + `Camera checks passed: X of 4`, 6 rows with 4 labels, Try again / See the correct steps, one correction, 5-try history, four limits block, full safety notice.
9. Remove old `Icons.tsx`/`illustration.ts` usage when unused; re-colour `Brand.tsx`; light-touch `DevReplay.tsx` accent only if quick.
10. Contrast script in `/tmp/contrast.mjs` (saved output here), screenshots after at 320/390/1280, keyboard and reduced-motion check, then Pass D states/motion.

## Pass A gate

- Baseline checks recorded. YES (all pass).
- Before screenshots saved in `/tmp/inhaler-ui-shots/before/`. YES (18 files).
- Edit map and ban-list hits written. YES (above).
- No source file changed. YES (only this new work log).

## Open needs for the CV and logic side

- None yet. UI can read everything it needs from `STEPS`, `COACH_CONFIG`, `StepEvaluation.metrics`, and `LiveEngineApi`.

## Pass B — Foundation

- Changes: rewrote `globals.css` with the 6.2 tokens (raw vars in `:root`, mapped in `@theme inline`), Atkinson font var, 3px `--focus` ring, ink-on-paper `.btn`/`.card`, selection colour, reduced-motion block. Old names are mapped once in `@theme inline` (surface, ink-soft, ink-faint, brand, brand-deep, brand-mist, accent-ink, amber, amber-soft, good, good-soft) so old screens stay usable until Pass C. Rewrote `layout.tsx`: Atkinson Hyperlegible 400/700 via `next/font/google`, `lang="en"`, paper themeColor, Geist removed. Added `Button.tsx` (primary/secondary/text, 48/52, disabled), `Chip.tsx` (neutral/pass/retry/error/you-checked), `VerdictBlock.tsx` (word, fix, numbers, 4px stripe, live region, fixed min height), `Header.tsx`, `Footer.tsx`. Reworked `SafetyNotice.tsx`: full `SAFETY_TEXT` visible, emergency sentence in `--emergency` weight 700, keeps the export and `<aside role="note" aria-label="Safety notice">`. Rewrote `Brand.tsx` to a plain ink wordmark, 20px, weight 700, with a small `currentColor` mark.
- Filename clash: this Mac is case-insensitive, so `icons.tsx` and the old `Icons.tsx` are the same file. To keep the old screens compiling, the old `Icons.tsx` stays until Pass C removes its imports; the three allowed glyphs live in `src/components/glyphs.tsx` (`EyeIcon`, `SoundIcon`, `HandIcon`, 1.5px stroke, 24px box).
- Weight clash: Atkinson has 400 and 700 only; the safety emergency sentence asks for 600 in 6.2. I used 700 (`font-bold`). Logged per 13.3.
- Gate B: typecheck pass, lint pass (fixed `no-html-link-for-pages` by using `next/link` in `Header.tsx`), build pass. Dev server `/` returns 200 and compiles. No dark token values remain in `globals.css`.
- Commit: `Add light theme tokens, Atkinson Hyperlegible, and shared UI primitives`.

## Pass C — Screens

Order: Home -> Notes -> Setup -> Practice -> Review.

### Home
- Changes: rebuilt `LandingScreen.tsx` to 6.8/7.1: plain masthead wordmark + `What it cannot check` / `Safety notice` links, ink headline `See the step. Fix the step.`, one primary `Start practice`, meta lines (`About 2 minutes. Placebo or empty inhaler.` and `No account. No uploads. Video stays in your browser.`), six step marks row, `What it checks` block with the camera checks list, the four verbatim limits, and `See how the checks work` details list, full `SafetyNotice` on card, footer line. Removed pill badge, second button, icon row, demo grid, and dark colours.
- Gate: screenshots at 390/1280, console clean, typecheck + lint pass. Fixed masthead so the wordmark stays on one line and the links wrap under it at 390px. Commit `Re-skin Home to the measuring-instrument direction`.

### Notes
- Changes: new `src/app/notes/page.tsx` (static server component) with the blocks in 7.5 in order: limits list with the four verbatim items and `cannotCheck` text, general line, `What it does check` from `checkSummary`, `Steps differ by brand` + `LABEL_NOTE`, the starting-values line, full `SafetyNotice`, Privacy block, back link at top.
- Gate: 390/1280 screenshots, one `h1`, console clean, typecheck + lint pass. Commit `Add the Notes page for limits, checks, and privacy`.

### Setup
- Changes: rebuilt `SetupScreen.tsx` to 7.2: `Setup check` + `Two permissions. The camera is optional.`, safety notice visible above the camera button, inhaler type with `Inhaler only` selected and spacer marked `Later` (disabled with reason), Camera and Microphone rows on card with state chips and hairline, 48px mic switch, four live checks with word states + 8px dots + details, one-fix block, `Start practice` primary disabled with a plain reason, `Use guided mode instead` text button + guided calm line, camera-denied `--error-soft` block with retry and `Practice without the camera`, loading line `Loading the camera checks…` with a static 2px bar. Kept all live-engine wiring, stable-state hold, auto-start path, and `live.stop()` paths. Removed the dev replay link from the user screen.
- Gate: screenshots at 390/1280, console clean, typecheck + lint pass. Fixed mic chip showing `Blocked` before the camera started. Commit `Re-skin Setup to the measuring-instrument direction`.

### Practice
- Changes: rebuilt `PracticeScreen.tsx` to 7.3 in a centred 480px column (520px frame with 20px gutters): top bar `Exit` + `Step X of 6`, `StepRail` (six marks, ink current pill, pass-soft done, outline upcoming, horizontal scroll on mobile), instruction as the `h1` + one status chip (`Camera checks this`, `Camera and mic check this`, `Timer and mic check this`, `You check this`, `Not checked`), 4:5 stage with `Preview stays on this device` tag or calm guided placeholder, `Demonstration` card, measurement strip/ring, `VerdictBlock` (PASS / TRY AGAIN / NOT CHECKED / YOU CHECKED, one fix from the engine, measured numbers, live region), `TimelineStrip` after a Press & breathe miss, actions (`Next` immediate + 1100ms auto-advance kept, `Try again`, timer buttons, `I did it`, `My label says not to shake`), `LABEL_NOTE`. Kept all engine calls, trackers, thresholds, timers, skip, and retry logic. Added live strip state (shake changes, position value, press state) from real engine data.
- Supporting files: `TimerRing.tsx` rebuilt as determinate ring with pass tick at 5 s and goal tick at 10 s, ink fill before pass; `StepRail.tsx`; `TimelineStrip.tsx` rebuilt as two-lane press/breath strip; new `MeasurementStrip.tsx` (`ShakeStrip`, `PositionStrip`, `PressBreatheStrip`, all `aria-hidden`); `CameraStage.tsx` overlay colours read from tokens (pass/retry/line-strong/card/ink), no drawing logic change; `illustration.ts` + `StepDemo.tsx` re-coloured to tokens, 400/700 weights only, no animation existed so it is static; `Button.tsx` accepts a `ref` for focus management.
- Gate: full guided walk at 390 and 1280 with screenshots of all six steps + Review, console clean, typecheck + lint + build pass. Fixed duplicate `fontWeight` in `StepDemo` and double-rotated ring ticks. Commit `Re-skin Practice to the measuring-instrument direction`.

### Review
- Changes: rebuilt `ReviewScreen.tsx` to 7.4: `Your practice run`, fact line `Camera checks passed: X of 4` or `Guided mode: you checked each step.` (no ring/score), six rows with chips (`Seen`, `Needs practice`, `Not checked`, `You checked`) and detail, `Try again` (first missed step) or `Practice again from the start` when nothing failed, `See the correct steps` toggle with demos and checks, one correction block in retry-soft/retry-ink or `No corrections this time.`, last-five camera tries list + `Clear history` with a confirm step (Escape cancels), always-visible `What we could not check` with the four verbatim limits, full `SafetyNotice`. Removed the old score ring and dark cards.
- Gate: 390/1280 screenshots, console clean, typecheck + lint + build pass. Commit `Re-skin Review and remove the unused old icons`.
- Cleanup: deleted `Icons.tsx` (no imports left) and `CameraGuide.tsx` (replaced by the calm placeholder). Updated `DevReplay.tsx` to the new token names and removed the temporary old-token mapping from `@theme`. Commit `Remove old icons and finish the token cleanup`.

## Pass D — States and motion

- States seen (screenshots in `/tmp/inhaler-ui-shots/states/` at 390 and 1280): guided idle, guided `YOU CHECKED` self-check, `NOT CHECKED` via `My label says not to shake`, `TRY AGAIN` hold short with one fix from the engine and measured time, and Setup loading (`Loading the camera checks…`). Console clean on every walk.
- Not reachable in headless Chrome (camera models never finish loading, and setup checks need a real face and inhaler): camera-live strips, camera pass, camera retry, press not-checked, camera denied, model error, mic off. Their markup and engine wiring were left intact; visual check pending a manual camera test.
- Strips and ring show real values only: guided ring is the real timer; camera strips render `waiting for camera` when not ready and `not checked` where the camera cannot check; no placeholder numbers were added.
- Motion: 180ms `step-enter` opacity fade on step change (inside `prefers-reduced-motion: no-preference`), 180ms button/chip colour transitions, 110ms linear strip marker. Verified with CDP emulation: normal mode step animation `step-enter` 0.18s; reduced mode `none` and transitions 0.001ms; ring has no CSS animation and keeps moving from its JS timer.
- Gate: typecheck + lint + build pass. Commit `Add practice states, measurement strips, and motion rules`.

## Pass E — Accessibility, contrast, layout

- Keyboard walk (headless Chrome, real Tab/Enter keys): Home tab order is `What it cannot check` -> `Safety notice` -> `Start practice` -> `See how the checks work`, in visual order, each with a 3px `--focus` ring at 3px offset. Enter on `Start practice` opens Setup. Setup tab order: wordmark -> Back -> inhaler choice -> Start camera -> mic switch -> Use guided mode instead -> footer; no trap. In Practice, focus lands on the step `h1` at start and after each step change (`tabIndex={-1}`). Review: Enter opens `See the correct steps` (`aria-expanded=true`); `Clear history` opens the inline confirm group, focus moves to `Cancel`, Escape closes it and returns focus to `Clear history`; confirming clears `localStorage` and shows `History cleared from this browser.`. Enabled Clear history whenever any attempt exists (guided or camera) so the guided walk can clear it.
- Contrast (`/tmp/contrast.mjs`, tokens read from `globals.css`): all 23 text pairs pass AA 4.5:1 (lowest 5.48:1 muted on paper). Focus 7.67:1 on paper, 8.35:1 on card; line-strong 3.68:1 on paper and 4.01:1 on card. Focus ring on the ink primary button is drawn 3px off the button edge, so it sits on the paper/card gap (7.67:1/8.35:1).
- Layout: no horizontal overflow at 320, 390, 640, 768 or 1280 on `/`, `/notes`, Setup, Practice, Review. No interactive control under 44px tall or 24px wide (all buttons/links >= 48px tall or wide paddings). 640px covers a 1280px window at 200% zoom.
- Structure: one `h1` per screen, one `main`; `header` on Home/Setup/Review/Notes, `footer` on Home/Setup/Review/Notes (added `AppFooter` to Setup); Practice is a focused flow with `main` and a `nav` step rail with `aria-current="step"`; live region `role=status aria-live=polite` on Practice and Review; camera canvas and strips `aria-hidden`; all controls have accessible names (mic switch uses `aria-labelledby`/`aria-describedby`).
- Gate: typecheck + lint pass. Commit `Fix keyboard access, contrast, and responsive layout`.

## Pass F — Bug sweep and regression

Checks: `npm test` 22/22 pass, `npm run typecheck` pass, `npm run lint` pass, `npm run build` pass. Greps clean: no gradients, blur, purple, `dark:`, uppercase tracking, emoji, banned fonts, shadow, icon libraries; no score words (only CSS `%` positions); no `console.log`, TODO, dev query params or `/tmp` references in `src/` (the only `variant=` hits are the `Button` prop). Safety text rendered identically on Landing, Setup, Notes and Review (DOM `innerText` equals `SAFETY_TEXT` word for word).

Regression list (section 8):

1. Landing `Start practice` -> Setup: checked by click and by keyboard Enter. Practice `Exit` -> Home: checked in browser after guided start. Camera stop on exit: checked by code path (`InhalerCoach.handleExitPractice` calls `live.stop()`).
2. Setup: inhaler choice, spacer `Later`, mic switch, `Start camera`, four checks, stable hold, guided button: seen in browser. Camera-denied fallback and mic-denied handling: code path read; not exercised in headless (camera models never finish loading). UNVERIFIED in browser.
3. Guided mode makes no camera or mic call: checked with a `navigator.mediaDevices.getUserMedia` counter across the full six-step guided walk: 0 calls.
4. Camera-mode engine (quality gate, landmarks, worker fallback, audio, trackers): `src/lib/**` and `useLiveEngine.ts` untouched; checked by diff and code read. Live camera mode UNVERIFIED in browser.
5. Snapshots and metrics from engine: checked by code read; no threshold constants added in components (only `COACH_CONFIG` reads).
6. Step 0 skip -> Not checked (seen), steps 1 and 5 self-check (seen), step 4 goal 10 s / pass 5 s (seen at 6.0 s pass and 2.4 s retry). Step 3 press timing is engine-side; guided timer fallback seen; camera check UNVERIFIED.
7. Camera overlays re-skinned only: diff shows colour/token changes only in `CameraStage.tsx`; live overlay UNVERIFIED.
8. Auto-advance 1100 ms and green hold: guided walk advanced after the hold; `COACH_CONFIG` unchanged (diff).
9. `TimelineStrip` after a Press & breathe miss: component exists in Practice and Review; could not produce a camera press miss in headless. UNVERIFIED in browser; wiring read.
10. Review: `Try again` first miss, `See the correct steps`, `Clear history` confirm, history key `inhaler-coach.history.v1`, `Camera checks passed: X of 4`: checked in browser/tests (history key unchanged, only `HISTORY_KEY` used).
11. Safety notice on Landing, Setup before camera start, Review, and Notes: seen in screenshots and DOM.
12. `LABEL_NOTE` on Practice: seen in DOM and screenshots.
13. Mic off/denied/noisy fallback to timer + self-check chip `You check this`: code path read; UNVERIFIED in browser.
14. ONNX missing fallback: worker/analyzer untouched; UNVERIFIED (would need to rename a public file, which is forbidden).
15. No network other than local files: Network domain during guided walk recorded only `http://127.0.0.1:3000`; no external URLs.
16. No new localStorage key: only `inhaler-coach.history.v1`.
17. `SAFETY_TEXT` name kept: grep.
18. `/dev/replay` loads in dev: checked in browser (`Dev replay`, `Development only`); build keeps the route.

## Pass G — Taste review

Skills note: `design-taste`, `unslop` and `design-motion` were not loaded as skills in this harness; their intent (reference rules, AI-tell removal, motion review) was applied by hand.

Round 1 (fresh screenshots `c-*.png`, `p*.png` in `/tmp/inhaler-ui-shots/after/`, 390 and 1280):
- Template-like: (1) the 4:5 guided placeholder was a huge empty card with one centred line; (2) Setup at 1280 left a long blank left column under the stage while Safety sat only in the form column; (3) Review repeated `Start again from the first step.` under `Practice again from the start`.
- Instrument-like: ruled step rows with numbered hairlines; ring ticks and the compact step rail; the verdict stripe carrying measured numbers and one fix. Kept.
- Fixes: guided placeholder is now a compact 140px card (`Preview stays on this device` tag kept); Safety moved under the preview in Setup's left column (mobile order unchanged: stage, safety, form); removed the repeated reason line on guided Review. Commit `Taste pass: compact guided stage, balanced Setup, and less repetition on Review`.

Round 2:
- Finding: the step rail wrapped into two rows at 480px, against `six marks in one row` on desktop. Fix: single nowrap row with horizontal scroll at all widths. Commit `Taste pass: keep the step rail in one scrollable row`. Recaptured every screen at 390 and 1280 (`r2-*.png`, `p*.png`).

Round 3:
- Looked at Home 390/1280, Practice 390/1280, Review 390/1280, Setup 390/1280, Notes 390/1280. Only nits: mobile step marks drop their connectors (decoration, no content lost); the rail clips at the 480px column edge on desktop but scrolls (allowed by 7.3). No files changed.
- Alignment: spacing uses the 4px set; left edges sit on the column edge on all screens. Hierarchy: Home headline; Practice instruction -> chip -> stage -> demo -> ring -> verdict -> action; Review fact line and one correction win.

## Pass H — Content and copy proof

- Strings read across `src/components/` and `src/app/` (Home, Notes, Setup, Practice, Review, Setup checks, Practice verdicts, chips, buttons). Sentence case throughout; no exclamation marks, no score or outcome promises, no banned words (grep clean; only code identifiers matched).
- Verbatim checks: four limits in Landing, Notes and Review; `SAFETY_TEXT` word for word on Landing, Setup, Notes and Review (DOM proof in Pass F); `LABEL_NOTE` (`Follow your inhaler label. Steps differ by brand.`) on Practice and via `/notes`; status chips (`Camera checks this`, `You check this`, `Not checked`); four review labels (`Seen`, `Needs practice`, `Not checked`, `You checked`); `Camera checks passed: X of 4`; `Preview stays on this device`; `No account. No uploads. Video stays in your browser.`.
- No sentence promises an outcome or names a check the app does not do. Limits stay visible on every Review, including a clean run.
- Wrote `docs/ui-direction.md` (tokens, font, reference file, token-only colour rule, 19 lines).
- Commit `Proof UI copy against the honesty rules`.

## Pass log

- Pass A (audit): complete. Gate A green.
- Pass B (foundation): complete. Gate B green.
- Pass C (screens): complete. Gate C green.
- Pass D (states and motion): complete. Gate D green.
- Pass E (accessibility, contrast, layout): complete. Gate E green.
- Pass F (bug sweep and regression): complete. Gate F green.
- Pass G (taste review): complete. Gate G green.
- Pass H (content and copy proof): complete. Gate H green.
- Pass I (final gate): complete. Gate I green.

## Pass I — Final gate

Commands (last lines):
- `npm run typecheck`: `tsc --noEmit`, exit 0.
- `npm run lint`: `eslint .`, exit 0.
- `npm test`: `tests 22`, `pass 22`, `fail 0`, exit 0.
- `npm run build`: routes `/`, `/_not-found`, `/dev/replay`, `/notes` static, exit 0.
- Production server: `npx next start --hostname 127.0.0.1 --port 3000` (left running). `/` 200, `/notes` 200, `/dev/replay` 404 (`This page could not be found.`).
- Production browser pass: Home -> Setup -> guided 6 steps -> Review reached; safety notice present on Home, Setup, Review; Network hosts only `http://127.0.0.1:3000`; console errors `[]`.
- Final screenshots in `/tmp/inhaler-ui-shots/final/` (`home`, `notes`, `setup` at 390/1280; `p1`-`p7` at 390/1280).
- `git status` clean before this log edit; owned files only (`src/app/**`, `src/components/**`, `docs/ui-worklog.md`, `docs/ui-direction.md`).
- Final commit: `Finish the UI: measuring-instrument direction, all screens and states`.

## Section 12 — Final report

Changed: light measuring-instrument theme (tokens from 6.2, Atkinson Hyperlegible 400/700), shared primitives (`Button`, `Chip`, `VerdictBlock`, `Header`, `Footer`, `glyphs`, `SafetyNotice`), re-skinned Home, Setup, Practice, Review, new `/notes` page, new `MeasurementStrip` and rebuilt `TimerRing`, `TimelineStrip`, `StepRail`, `CameraStage` colours, re-coloured `StepDemo`/`illustration`, deleted old `Icons.tsx` and unused `CameraGuide.tsx`, updated `DevReplay` to tokens, motion and reduced-motion rules, accessibility fixes (focus return on Clear history, Setup footer, single-row rail), plus `docs/ui-direction.md` and this log.

Verified: guided mode end to end (all six steps, pass, retry, not-checked, self-check, Review, Try again, See the correct steps, Clear history confirm, Escape), no `getUserMedia` in guided mode, keyboard walk and focus rings, contrast pairs (all pass), widths 320/390/640/768/1280, exact safety text, verbatim limits, network local only, `/dev/replay` dev 200 / prod 404, 22 tests, typecheck, lint, build.

Not verified in browser: live camera mode (model loading never finishes in headless Chrome and there is no real inhaler in view): camera-live strips, camera pass/retry, press not-checked, camera denied, mic denied/off fallback, model error, camera overlays, and `TimelineStrip` after a camera Press & breathe miss. These were checked by code reading only; `src/lib/**` and `useLiveEngine.ts` were not modified.

Not done: skills `design-html`, `design-motion`, `design-taste`, `unslop`, `design-shotgun`, `plan-design-review` and `browse` were not loaded in this harness; their intent was applied by hand (CDP scripts drove Chrome for screenshots and checks).

## Visual upgrade after user review (after Pass I)

User feedback: the light pass looked like plain white pages. Changes:

- Foundation: headings moved to Instrument Sans (`--font-display`, layout.tsx), body stays Atkinson Hyperlegible. Added shadow tokens (`--shadow-card`, `--shadow-lift`), `pass-bright` and `paper-deep` tokens, and a `light` Button variant for dark bands.
- Home: dark ink hero band with an accent headline, a decorative product preview card (step 4, ring, two check bars, Pass block), a 6 / 4 / 0 facts strip, cards with shadow in `What it checks`.
- Setup: camera box is now a dark viewfinder panel with light text and pills.
- Practice: guided placeholder is a slim ink bar, demo card has depth and a larger drawing, ring is 240px with a thicker stroke and visible track, verdict block drops its empty 184px height when idle.
- Checks: typecheck, lint, test (22/22), build all pass. Screens checked in the browser at 1280 and 390: Home, Setup, Practice step 1.

## Dark re-skin — Pass 1 (foundation)

- `src/app/layout.tsx`: Geist (400–700), Geist_Mono (400–500), STIX_Two_Text italic; themeColor `#070A0A`; body font Geist.
- `src/app/globals.css`: dark tokens from prompt 3.1 only; `@theme inline` colour names; `.btn` (8px radius; primary, secondary, quiet, danger), `.card`, `.mono-label`, `.hero-panel` (the one allowed linear gradient), `.hero-glow` (teal radial at .10), `.viewfinder`, `.reveal-armed`, `.scan-bar`, 3px `--focus` ring; shadow tokens deleted. Old light-theme colour names are mapped to the new tokens temporarily until Pass 6.
- `src/components/Button.tsx`: variants primary, secondary, quiet, danger; temporary `text`→quiet and `light`→secondary aliases until screens are rewritten.
- `src/components/Chip.tsx`: mono 12px, 6px radius, tones neutral, you-checked, teal, amber, red; temporary pass/retry/error aliases until Pass 6.
- Grep: no old hex or font names left in `src/` except two canvas fallback hex values in `CameraStage.tsx` (fixed in Pass 2).
- Gate: typecheck, lint, build pass. Commit `Set the dark teal palette, Geist fonts, and rectangle buttons`.

## Dark re-skin — Pass 2 (shared parts)

- `Header.tsx`: sticky 64px dark glass bar (`rgba(7,10,10,.78)`, 12px blur, 1px `--line` bottom), 1200px frame, brand left, links/actions right.
- `Brand.tsx`: 15px 600 ink wordmark; small inhaler glyph in teal with one red canister stroke.
- `Footer.tsx`: 1200px, hairline top, mono 12px `--mute` line.
- `SafetyNotice.tsx`: surface card, 14px radius, 16px 600 title and 16px body, emergency sentence in `--red-text` 600. `SAFETY_TEXT` export unchanged.
- `VerdictBlock.tsx`: 14px surface card, 4px left stripe (pass teal, retry amber, unchecked/you-checked/idle line2), word 26–32px 600, fix 18px 600, detail 14px mono `--mute`; idle has no min-height.
- `TimerRing.tsx`: `--line` track, `--teal`/`--amber` fill, mono 500 `--ink` value (tabular), mono 12px uppercase label, teal-bright pass tick, mute goal tick, teal halo from pass progress.
- `StepRail.tsx`: single row, mono `01`–`06`, active ink name with 2px teal underline, done teal number + dot, failed red-text number, upcoming faint; `aria-current="step"` kept.
- `MeasurementStrip.tsx` and `TimelineStrip.tsx`: `--box` tracks with `--line2` borders, `--teal` fill, `--amber` retry bands, mono labels/values, same text.
- `StepDemo.tsx` + `illustration.ts`: dark palette (teal inhaler body `#1F8578`/`--teal`, `#C9B79C` skin, `--amber` warning, dark card glass), no white fills except low-opacity ink highlights.
- `CameraStage.tsx`: canvas reads `--teal`, `--amber`, `--line2`, `--surface`, `--ink`; fallbacks updated to the dark values. No drawing logic changed.
- New: `Reveal.tsx` (IntersectionObserver fade/lift for Home only, off with reduced motion and without JS) and `Viewfinder.tsx` (teal corner brackets, camera-off framing guide).
- Gate: typecheck, lint, test (22/22), build pass. Commit `Re-skin the shared components to the dark teal theme`.

## Dark re-skin — Pass 3 (Home)

- `LandingScreen.tsx`: sticky glass nav (section links on md+, primary `Start practice` always), 24px hero panel (border `--line2`, allowed gradient + teal radial glow) with mono eyebrow, `See the step. Fix the step.` headline (`Fix the step.` in `--teal-bright`), STIX italic `one clear fix` in the existing hero paragraph, rectangle primary + secondary buttons, small print and privacy line with eye glyph.
- Hero right: new flat inline SVG inhaler (teal body, dark cap, red canister band, dotted timer ring, three breath arcs, mono ticks), `aria-hidden`; two glass bubbles (one hidden below `sm`): pulse glyph + `Step 4 of 6 · Press & breathe`, and `Pass · Breath lasted 3.4 s` in teal.
- Under hero: stat strip (6 steps / 4 camera checks / 0 uploads with teal `0`) and the six steps as mono ticks `01 Shake — …` using `railName`.
- Numbered sections with `Reveal` (Home only): `01 — What it checks` ruled tables `The camera checks` / `It cannot check`; `02 — How a try works` with bordered `See how the checks work` disclosure (six step rows, mono numbers); `03 — Limits and safety` with the full `SafetyNotice`.
- Gate: typecheck, lint, build pass. Commit `Re-skin Home to the dark teal hero layout`.

## Dark re-skin — Pass 4 (Setup)

- `SetupScreen.tsx`: dark viewfinder panel (`.viewfinder` 20px radius, `--line2` border, 8px padding ring, near-black inner, teal corner brackets), camera-off state with mono `CAMERA OFF` eyebrow, 22px ink title `Start the camera`, 16px body helper and faint head-and-shoulders guide; loading state mono `Loading the camera checks…` with indeterminate teal bar; error title in `--red-text`; corner pill `Preview stays on this device` and mic pill in mono.
- Controls panel: surface card 18px radius with hairline rows; device radio cards with teal border + `--teal-bg` when chosen, spacer card in `--box` marked Later; Camera and Microphone rows with chips (teal Ready / red Blocked / neutral) and 48px mic switch (teal when on); Setup checks with mono status `Waiting` / `OK` / `Fix` / `Off` (prompt 4.9 wording) and 6px dots; one-fix block (teal / amber / neutral tint); error panel in `--red-bg` with `--red-text`; primary `Start practice`, quiet `Use guided mode instead`, `Stop camera`.
- Kept all live-engine wiring, stable hold, auto-start path and `live.stop()` calls.
- Gate: typecheck, lint, test (22/22), build pass. Commit `Re-skin Setup to the dark viewfinder layout`.

## Dark re-skin — Pass 5 (Practice)

- `PracticeScreen.tsx`: 560px column; top bar `Exit` quiet + mono `Step X of 6`; single-row `StepRail`; `h1` 32–44px 600 tight tracking; chip row with mono chip and mono upright/tilted readout; camera stage in `.viewfinder` with teal corner brackets and mono glass pills; guided mode uses a slim surface bar (`Guided mode. No camera.` mono teal, `Preview stays on this device` mono mute) instead of a big empty box; demo card surface 18px radius 1px line with mono `Demonstration` caption; measurement area, ring (240px) and `VerdictBlock`; `LABEL_NOTE` mono 12px under a hairline.
- Verdict words set to the prompt 2 list: `Pass`, `Retry`, `Not checked`, `You check this` (was uppercase PASS / TRY AGAIN / NOT CHECKED / YOU CHECKED).
- All step flow, timers, trackers, auto-advance, self-check and engine wiring untouched.
- Gate: typecheck, lint, test (22/22), build pass. Commit `Re-skin Practice to the dark theme`.

## Dark re-skin — Pass 6 (Review, Notes, DevReplay, cleanup)

- `ReviewScreen.tsx`: stat block for `Camera checks passed: X of 4` (mono teal number, mono mute label; full sentence kept for screen readers in `sr-only` + visible label). Guided line kept. Six steps as ruled rows with mono numbers and chips (Seen teal, Needs practice amber, Not checked neutral, You checked neutral) in 720px column. One correction block in amber tint, or `No corrections this time.` Last-five camera tries as mono rows; `Clear history` is a secondary button and turns `danger` red only in the confirm step (escape/focus return untouched). Limits as ruled list; `SafetyNotice`; quiet `Back to home`; footer.
- `src/app/notes/page.tsx`: 900px frame, mono `Notes` eyebrow, ruled limits list, numbered sections `01` What it does check, `02` Steps differ by brand, `03` Privacy, `SafetyNotice`; all copy unchanged.
- `DevReplay.tsx`: classes moved to the dark tokens (surface cards, box inputs, teal selected radio, amber `Development only`, red error panel, mono report pre). Logic untouched.
- Cleanup: removed the temporary old-token mapping from `@theme` in `globals.css`; `Button` now has only primary/secondary/quiet/danger; `Chip` only neutral/you-checked/teal/amber/red.
- Gate: typecheck, lint, test (22/22), build pass. Commit `Re-skin Review, Notes, and DevReplay to the dark theme`.

## Dark pass — round 1

Screens looked at (production server `next start` on 127.0.0.1:3001, fresh screenshots in `/tmp/inhaler-ui-shots/dark-r1/`, 390×844 and 1440×900): Home top/checks/safety/full, Setup, Practice step 1 (guided), timer running, Review, Notes. Console events `[]`, no horizontal overflow at 320/390/640/768/1280/1440.

(a) Still reads wrong:
- Practice countdown ring (Shake timer) was amber while running; a live timer should read teal, amber only for the pre-pass hold.
- Step rail clipped `06 After-care` mid-word in the 560px column at 1440.
- `Preview stays on this device` pill overlapped the top-left teal corner bracket in Setup and Practice.
- Camera-off framing guide was too strong; its head circle sat behind the text like a halo.

(b) Leftover cream/white box, pill button, or old colour: none found.

(c) Good and kept: hero panel with the flat inhaler illustration and two glass bubbles; teal/red/amber discipline (red only on the emergency sentence); ruled tables and mono labels on Home, Review, and Notes.

Fixes: countdown ring tone teal; StepRail tighter gaps and 11/12px type so all six items fit at 560px (still scrolls on narrow); preview pill moved to top-centre; framing guide enlarged to 88% at 25% opacity.
- Gate: typecheck, lint, test (22/22), build pass. Commit `Dark taste round 1: teal countdown ring, fitted step rail, and clear viewfinder labels`.

## Dark pass — round 2

Screens looked at (production server on 127.0.0.1:3001, fresh screenshots in `/tmp/inhaler-ui-shots/dark-r2/`, 390×844 and 1440×900): Home top/checks/safety/full, Setup, Practice step 1 (guided), timer running, Review, Notes. Console events `[]`, no horizontal overflow at 320/390/640/768/1280/1440. Round 1 fixes verified: countdown ring is teal, all six rail items fit at 560px, preview pill clear of the brackets, camera-off guide faint.

(a) Still reads wrong:
- At 390px the teal `Pass · Breath lasted 3.4 s` bubble sat over the inhaler mouthpiece.
- Notes had bare `01` / `02` / `03` eyebrows with no label, unlike the labelled numbered heads on Home; they looked unfinished.

(b) Leftover cream/white box, pill button, or old colour: none found.

(c) Good and kept: the hero at 1440 (flat inhaler, dotted ring, breath arcs, two glass bubbles, teal `0` stat) and the Review ruled list with mono numbers and chips.

Fixes: the Pass bubble is static under the illustration below `sm` and absolute at `sm+`; removed the bare numeric eyebrows on Notes.
- Gate: typecheck, lint, test (22/22), build pass. Commit `Dark taste round 2: keep the hero bubble off the mouthpiece and tidy Notes heads`.

## Dark pass — round 3

Screens looked at (production server on 127.0.0.1:3001, fresh screenshots in `/tmp/inhaler-ui-shots/dark-r3/`, 390×844 and 1440×900): Home top/checks/safety/full, Setup, Practice step 1 (guided), timer running, Review, Notes. Console events `[]`, no horizontal overflow at 320/390/640/768/1280/1440. Round 2 fixes verified: the Pass bubble now sits under the illustration at 390, clear of the mouthpiece; Notes heads are clean.

(a) None.

(b) None.

(c) Good and kept: the hero panel with the flat inhaler and glass bubbles, teal/red/amber discipline (red only on the emergency sentence), ruled tables and mono labels across Home, Review, and Notes.

No files changed; round is clean.

## Dark pass — Pass 8 (final gate)

- `npm run typecheck`, `npm run lint`, `npm test` (22 pass, 0 fail), `npm run build` — all exit 0. Routes: `/`, `/_not-found`, `/dev/replay`, `/notes`.
- Greps over `src/`: `f4f6f1`, `13211c`, `2d3fb8`, `14654a`, `8e2333`, `atkinson`, `instrument` — none. `dark:` — none. `linear-gradient` — only the allowed hero panel line in `globals.css`. `radial-gradient` — only the low-alpha teal hero glow. `backdrop` — only the sticky `Header` nav and the two Landing hero bubbles. `rounded-full` — dots, the `TimerRing` wrapper, and the mic switch track/knob only. `console.log` — none. `TODO` — none. Other raw hex: `layout.tsx` themeColor `#070A0A` (required), illustration values `#1F8578`/`#C9B79C` (prompt 4.10), canvas fallbacks in `CameraStage.tsx`.
- Safety text: the `<p>` inside the notice has `innerText` equal to `SAFETY_TEXT` word for word (388 chars) on Home, Setup, Review, and Notes.
- Contrast (calculated from the tokens): mute/bg 7.75, mute/surface 7.13, body/surface 11.68, body/bg 12.69, ink/bg 17.44, teal/bg 10.61, teal-ink/teal 9.03, red-text/surface 7.25, red-text on red-bg+surface 6.23, amber-text/surface 11.44, amber-text on amber-bg+surface 8.74, focus/bg 15.83, focus/surface 14.57. All text pairs pass 4.5:1 (`--faint` is used only for disabled/upcoming).
- Guided mode: 0 `getUserMedia` calls across the six-step walk; network hosts only `http://127.0.0.1:3001`; `/dev/replay` shows the 404 page in production; console errors `[]`.
- Targets at 390px: no interactive control under 44px tall or 24px wide on Home, Review, Notes.
- Camera mode in headless Chrome is still unverified (models never finish loading, no real inhaler view).
- Server on port 3001 stopped. `git status` clean on `ui/screens`. Not pushed.
- Final commit: `Finish the dark re-skin: rounds, cleanup, and final report`.

## Home rebuild — Pass 0 audit

Fetched AfterShock with curl (`/tmp/as.html`, `/tmp/as-main.css`, `/tmp/as-main.js`). Verified devices:

1. Pinned hero: `.pano { height: 440vh; position: relative }` with `.pano .pin { position: sticky; top: 72px; height: calc(100vh - 84px); min-height: 560px; padding: 0 12px }`. Mobile: `top: 56px; height: calc(100svh - 68px); min-height: 520px; padding: 0 8px`.
2. Hero card + canvas + fade: `.pano .card { border-radius: 24px; overflow: hidden; height: 100%; background: var(--box) }`, `#p3` absolute inset 0. `.fade { background: linear-gradient(90deg, var(--box) 0%, var(--box) 30%, transparent 50%) }`.
3. Scroll progress drives everything: JS `r = -rect.top / (rect.height - innerHeight)`, clamped 0..1, passive scroll listener, resize recalc; stage by thresholds `.3 / .62 / .88`.
4. Glass caption bubble: `.bub { position: absolute; top: 40px; right: 40px; border-radius: 18px; padding: 16px 22px 16px 16px; backdrop-filter: blur(10px); 1px border; box-shadow: 0 18px 40px -24px }`, 40px icon `i`, `span` 20px with `transition: opacity .35s, transform .35s` and `.out { opacity: 0; transform: translateY(6px) }`, `aria-live="polite"`.
5. Progress bars: `.prog { bottom: 18px; gap: 6px }`, `b { width: 22px; height: 3px; border-radius: 2px; background: var(--line) }`, active `.on { background: var(--ink) }`.
6. Char reveal: JS splits `.rv` text nodes into `span.ch` with `transitionDelay = i * 18ms`; CSS `.rv .ch { color: var(--line2); transition: color .5s cubic-bezier(.16,1,.3,1) }`, `.rv.in .ch { color: inherit }`, `em` from `--acc-soft` to `--acc`; IntersectionObserver `threshold: .6`, unobserves after add; reduced motion adds `.in` immediately and sets `transition: none; color: inherit`.
7. Pin-and-swap story: `.story { display: grid; grid-template-columns: minmax(0,600px) minmax(0,1fr); gap: 40px }`, `.story .sc { min-height: 100vh; display: flex; align-items: center; padding: 12vh 0 }`, `.stage { position: sticky; top: 72px; height: calc(100vh - 72px) }`. Observer reads `article.dataset.s` on scroll into the middle and sets `stage.dataset.s`; layered `.ov { opacity: 0; transition: opacity .45s }` swap by attribute.
8. Mobile story: `.story { grid-template-columns: 1fr; gap: 0 }`, `.story .stage { position: sticky; top: 64px; order: -1; height: 42vh; background: var(--bg); z-index: 2 }`, `.sc { min-height: auto; padding: 28px 0 }`; stage `36vh; top: 56px` on small phones.
9. Type rhythm: `h1 { font-size: clamp(38px,6.4vw,60px); font-weight: 500; line-height: 1.02; letter-spacing: -.035em }`, `h2 { clamp(28px,4.6vw,36px); 500; tracking -.025em }`, `.lede { font-size: 18px }`, paragraphs max ~52ch.
10. Kickers and data: `.kick { display: flex; gap: 10px; font: 500 12px Geist Mono; text-transform: uppercase; letter-spacing: .06em; color: var(--mute) }` with accent index `span`; `.kick-lead { font-size: clamp(20px,2.2vw,26px); letter-spacing: -.015em; color: var(--ink) }`; `.eqr .e { font: italic 21px STIX Two Text }` with bold non-italic symbol and 13px mono note; `.eqr .g` 13.5px mute.
11. Buttons: `.pill { border-radius: 2px; padding: 10px 18px; font-size: 14px; font-weight: 500 }`, one solid `.dk` and one outlined.
12. Closing CTA: `.close { text-align: center; padding: 140px 0 120px }`, `h2 { clamp(38px,6.4vw,60px); tracking -.035em; line-height 1.02 }`, one big sentence and a button — a closing block, not a footer.

Will NOT copy: San Francisco street canvas and photo frames, earthquake content, cream palette, red accent, theme toggle, address input, marquee/ticker auto-cycling screens, any numbers or copy. Palette stays dark teal (`docs/ui-direction.md`); only mechanics and craft are copied.

## Home rebuild — Pass 1 to 6 log

- Pass 1: `layout.tsx` loads Geist, Geist_Mono, Instrument_Serif (400 normal + italic), STIX_Two_Text; `globals.css` maps `--font-serif` to Instrument Serif and keeps `--font-stix` for STIX; added `.display-em` (Instrument Serif italic, 1.04em, line-height .98, teal-bright) and `.stix-em`. Commit `Add Instrument Serif and the display accent style`.
- Pass 2: new `RevealHeading.tsx` (per-char spans, 14ms stagger capped at 180ms, armed by JS only, IntersectionObserver threshold .45, plain ink without JS or under reduced motion, DOM text intact) and all `.rv-head`, `.hero-*`, `.home-story`, `.story-*`, `.step-strip` styles. Commit `Add RevealHeading and the hero and story styles`.
- Pass 3: new `HeroScene.ts` (canvas 2D inhalation instrument: floor ruler, 60-tick timer ring, inhaler, cap outline, shake arcs, breath arcs, puff rings, pass check) and `HomeHero.tsx` (340vh pin, sticky card, 4 stages, caption bubble with out/swap, 4 progress bars, rAF only while visible, DPR cap 2, cached rect, static SVG fallback behind canvas, reduced-motion static frame, inline glyph per stage). Landing hero replaced. Commit `Rebuild the Home hero as a pinned inhaler scene`.
- Pass 4: intro block (`Six steps, one clear breath.`, kick-lead, six-step ruled strip with 1600px perspective on desktop) and `HomeStory.tsx` (three scenes, sticky stage, layered SVG states, observer with rootMargin -45% 0px -45%, mobile sticky stage on top, progress `01 / 03`). Commit `Add the Home scroll story with sticky stage`.
- Pass 5: final Home structure — `01 — What it checks` (ruled tables + facts strip), `02 — One try, step by step` (six steps with glyphs + `See how the checks work` disclosure), `03 — What it cannot check`, `04 — Safety` (SafetyNotice always visible), new `HomeCta.tsx` (START kicker, `Start with one breath.` with Instrument Serif, both buttons, closing ring, privacy line). Commit `Finish Home sections and the closing call to action`.
- Pass 6 checks (production server on 3001, headless Chrome via CDP scripts in `/tmp`): heading DOM text equals visible text for all five RevealHeadings; `SAFETY_TEXT` innerText equals word for word on Home (388 chars), Setup and Notes; no horizontal overflow at 320/390/640/768/1024/1280/1440; keyboard walk visits nav links, header CTA, hero buttons, closing buttons, disclosure and footer with a 3px `--focus` ring on every stop; canvas DPR ratio 1 (cap 2), `aria-hidden="true"`; reduced motion: `.hero-pano` height auto, pin static, story stage static, chars full ink, all text present; no JS: h1 in ink, fallback SVG visible; stage captions change at each quarter (`Step 1 of 6 · Shake the inhaler.` … `Step 4 of 6 · Press and breathe in slowly.`); story active index follows scenes 0/1/2. Screenshots saved in `/tmp/home-shots/`.
- Commit `Harden Home motion, accessibility, and performance`.

## Home rebuild — Pass 7 sanity

- Production server on 3001 (headless Chrome 1440 and 390): Setup, Practice step 1 (guided), Notes and full guided walk to Review. No font fallback, contrast or clipping spillover from the new fonts/tokens. Guided walk made 0 `getUserMedia` calls; `SAFETY_TEXT` innerText equals word for word on Review. No files changed; no commit.

## Home rebuild — Pass 8 taste rounds

### Home taste round 1

(a) Still cheap: (1) the `CANISTER` label overlapped the cap outline and ring ticks in the hero; (2) on 390 the hero scene crowded the privacy line and the bubble; (3) the story frame read small in its 480px column.
(b) New idea: hairline plate frame with a mono `INHALER COACH / 01` corner label on the hero card (idea 6), a masked dotted grid at 5% ink inside the hero card (idea 9), and the verdict chip tick drawing on when scene 3 is active (idea 10).
(c) Kept: the Geist + Instrument Serif heading mix, the char reveal, the sticky story stage on mobile.
Fixes: moved `CANISTER` outside the ring with a leader line; mobile hero scale `w*0.58` and centre `0.70h`; story frame `max-width: 520px`; CTA line to `clamp(44px,8vw,110px)`. Checked at 900/1100/1280/1440 and 390; no overflow. Commit `Home taste round 1: plate frame, dotted grid, and verdict tick`.

### Home taste round 2

(a) Still cheap: (1) the big `4` and `CHECKS` label in the camera stage collided with the shoulder outline; (2) the hero had no cue that it is a scroll scene at rest; (3) the desktop hero scene read static until the first scroll.
(b) New idea: a small mono `SCROLL` cue with a 1px vertical line in the hero card bottom-right, fading out as soon as stage 2 starts (idea 3); it is hidden on phones and under reduced motion.
(c) Kept: the plate frame and bottom-left `INHALER COACH / 01`, the dotted grid, and the sticky mobile story stage.
Fixes: stacked `4` above `CHECKS` at the bottom-left of the camera stage. Verified `SCROLL` cue opacity 1 at the start and 0 in stage 2. Commit `Home taste round 2: scroll cue and camera stage numeral`.

### Home taste round 3

(a) Still cheap: (1) on 390 the hero labels (`CANISTER`, `MOUTHPIECE`, `PRESS & BREATHE`) collided with the dotted ring ticks; (2) the breath arcs in the story timer graphic touched the `3.0` numeral; (3) the six-step strip read as a plain card grid.
(b) New idea: a ruler row of 25 ticks (every fourth tick taller) under the six-step strip (idea 8).
(c) Kept: the hero plate frame, the dotted grid, the reveal headings and the sticky mobile stage.
Fixes: on phones the hero hides the two leader labels and tucks the stage label inside the ring; desktop keeps the labels. Moved the story breath arcs 16 units right. Commit `Home taste round 3: mobile hero labels and the step ruler`.

### Home taste round 4

(a) Still cheap: (1) at 320×640 the hero scene overlapped the buttons and small print, and the bubble covered the privacy line; (2) at 320 the two stacked full-width buttons plus small print left no room for the scene; (3) `768` used the desktop pin (340vh) but read fine.
(b) New idea: none kept this round; the fix itself was the work (short-screen hero tier).
(c) Kept: the 390 hero composition and the desktop hero plate.
Fixes: a `max-width: 767px and max-height: 720px` tier tightens the hero copy (title 34px, lede 15px, buttons 44px) and hides the hero small print (the same two lines repeat word for word in the closing CTA); the canvas uses a smaller scale and lower centre on short screens. 320×640 and 390×844 verified with fresh screenshots; no overflow. Commit `Home taste round 4: fit the hero on short phone screens`.

### Home taste round 5

(a) None. Fresh 1440 and 390 screenshots of hero (4 scroll points), story (3 scenes), the numbered sections, SafetyNotice, closing CTA, 768 and 320: no collision, no clipped text, no overflow.
(b) None added.
(c) Kept: the desktop hero (plate frame, SCROLL cue, leader labels, floor ruler), the 320 short-screen tier, the closing CTA with `one breath.` in Instrument Serif.
No files changed.

### Home taste round 6

(a) None. Re-ran the full accessibility script on the final build: no overflow at 320/390/640/768/1024/1280/1440; keyboard walk intact with 3px focus ring; canvas DPR 1 and `aria-hidden`; reduced motion static (pano auto, pin and stage static, chars full ink, safety text present); no-JS h1 in ink with fallback SVG visible; `SAFETY_TEXT` exact on Home, Setup and Notes.
(b) None added.
(c) Kept: same as round 5.
No files changed. Two clean rounds in a row; taste rounds stop.

## Home rebuild — Pass 9 final gate

- Gates: typecheck, lint, test (22 pass), build — see final report.
- Copy: `SAFETY_TEXT` innerText exact (388 chars) on Home, Setup, Review and Notes; guided walk to Review made 0 `getUserMedia` calls on the final build.
- Server on 3001 stopped. `git status` clean on `ui/screens`. Not pushed.

## Family focus, centred story slides — Pass 0 plan (earlier transition, since replaced by the dissolve)

Baseline at `646ca9a`: typecheck, lint, test (22 pass), build all green.

Copy changes planned (parents and children; all fixed strings, numbers and limits stay word for word):
- `layout.tsx`: metadata description → parents and children.
- `HomeHero.tsx`: kicker "For parents and children"; h1 "Learn it together. / Get the step right." (accent "Get the step right."); lede with "one clear fix" STIX emphasis; 4 captions lightly parent/child framed.
- `LandingScreen.tsx`: intro paragraph → parents and children; 01 parent sentence; 02 helper line; 03 optional line.
- `HomeCta.tsx`: one line "Sit beside your child. Take one try together." above the fixed lines.
- `HomeStory.tsx`: kickers "What the camera sees" / "What it hears" / "One clear fix"; paragraphs and short parent helpers per scene; data strings unchanged.
- `notes/page.tsx`: intro "your child's lungs"; one parent line; privacy line "The last five tries…".
- `SetupScreen.tsx`, `PracticeScreen.tsx`, `ReviewScreen.tsx`: one parent helper line each, near the heading.
- `steps.ts`: `summary` lines only, parent-facing, same numbers.

New story structure: `.home-story` (320vh) → `.story-pin` sticky → `.story-card` (24px radius, `#0d1414`, `--line2` border, clipped) → three `.story-slide` absolute grids (`minmax(0,1fr) auto`): centred `.story-figure` SVG on top, `.story-copy` (kicker, RevealHeading h2, paragraph, data row, `01 / 03` counter) at the bottom, plus a canvas overlay (later replaced by `.story-dissolve`). Active slide from passive scroll + rAF throttle on cached section rect. Reduced motion and no-JS: auto height, static stacked slides, no canvas.

Earlier transition state machine (now removed): idle → pull-in (t 0..0.5, easeInCubic radius, spiral angle, opacity ramp) → swap at t = 0.5 (`onMid` sets the new active slide under full cover) → spin-out (t 0.5..1, easeOutCubic, decelerating rotation, radial reveal, global alpha fade) → clear and stop rAF. Trigger only when the active index changes after first paint; minimum 180ms between starts; mid-flight change retargets the newest index; after finish, run once more if the scroll index differs; skip and swap instantly when `document.hidden` or reduced motion; cancel on unmount and resize. Canvas: `cell = clamp(round(min(w,h)/22), 14, 28)`, DPR cap 2, seeded tile table per resize, axis-aligned squares in ink + teal on the dark card. Duration 700ms desktop / 560ms phone.

## Family focus — Pass 1 copy

- `layout.tsx`: metadata description now "Inhaler practice for parents and children…".
- `HomeHero.tsx`: kicker "For parents and children"; h1 "Learn it together. / Get the step right." (accent "Get the step right."); lede adds "Your child does the steps… one clear fix to practise together."; captions lightly parent/child framed.
- `LandingScreen.tsx`: intro paragraph for parents and children; 01 parent sentence ("The camera watches your child's hands…"); 02 helper ("Read each step aloud. Your child does it, then taps I did it."); 03 line ("The same limits apply to every child and every try.").
- `HomeCta.tsx`: "Sit beside your child. Take one try together." above the fixed lines.
- `HomeStory.tsx`: kicker "01 — What the camera sees"; scene paragraphs for parents and children; helpers "Stay in view and guide them if they need help." and "Count out loud with your child."
- `notes/page.tsx`: "your child's lungs"; "For parents: read the limits once before the first try."; privacy "The last five tries stay on this device. They hold labels and short text only."
- `SetupScreen.tsx`: "Sit beside your child. Keep the inhaler upright and the face in view."
- `PracticeScreen.tsx`: "Read the step aloud. Your child does it, then taps I did it."
- `ReviewScreen.tsx`: "Read the one fix together before the next try."
- `steps.ts`: `summary` lines only, parent-facing, numbers unchanged.
- Checks: typecheck, lint, 22 tests, build green. `SAFETY_TEXT` exact on Home, Setup, Review, Notes. No overflow at 320/390 on Home, Notes, Setup, Practice, Review. Guided walk makes 0 `getUserMedia` calls.

## Family focus — Pass 2 story slide deck

- `HomeStory.tsx` rebuilt: `.home-story` → `.story-pin` → `.story-card` with three `.story-slide` articles (SVG figure centred in row 1, copy column at the bottom in row 2, `01 / 03` counter row 3 right-aligned) and the old transition canvas (now replaced by `.story-dissolve`).
- Base CSS is the static stacked fallback (no JS and reduced motion): auto height, centered figure above copy, hairline divider, all three slides visible, headings full ink. JS adds `.armed` for the 320vh pinned deck, sticky pin (`top: 72px`, `height: calc(100vh - 84px)`, `min-height: 560px`), rounded `#0d1414` card and absolute slides that swap on `data-active` (opacity + 8px/0.985 transform, .45s). Active slide comes from a passive scroll listener + rAF throttle on a cached section rect; heading remounts with the active cycle so `RevealHeading` replays.
- Data rows: scene 1 inline tick chips (four camera checks exact); scene 2 four mono stat cells (2×2 on phones); scene 3 the four verdict chips.
- Phone: pin `top: 64px`, `height: calc(100svh - 76px)`, `min-height: 500px`; figure `min(42vh, 68vw)`; paragraph 15px max 44ch; stats 2×2. Short screens (max-width 767px, max-height 720px): tighter padding, 20px heading, 13px paragraph, hidden helper, smaller chips/stats.
- Old `.story-scenes`, `.story-scene`, `.story-stage`, `.story-frame`, `.story-layer` CSS removed. `verdict-tick` now keyed to `.story-slide[data-active="true"]`.
- Checks (1440, 1280, 1100, 900, 768, 390, 360, 320 and 320×640, 1280×720, 1440×900): no overlap between figure and copy, counter inside the card, no card scrollbar, no page overflow. Reduced motion and no-JS: three static slides, SVG figures visible, headings ink, old transition canvas hidden.

## Family focus — Pass 3 earlier slide transition (now removed)

- New `src/components/<old transition>.ts` (removed in the dissolve task): pure tile grid + draw helper. `cell = clamp(round(min(w,h)/22), 14, 28)`, `cols = ceil(w/cell)+2`, `rows = ceil(h/cell)+2`, precomputed `{ ox, oy, r, base, kind, size }` per tile with a seeded hash. Tiles are axis-aligned squares in `#0b1010` (55%), ink (35%) and teal (10%) from the palette; checker bands (`(col+row) & 1`) make the highlights form spiral arms under the differential rotation. A 72% dark scrim and `#0b1010` blocks sit above the slides so the swap stays hidden in the gaps. Phase A: `R = 1 - easeInCubic(u) * 0.25`, turn `easeInQuad(u) * 2`, opacity ramp over the first 12%. Phase B: `R = 0.75 + easeOutCubic(v) * 0.37`, turn continues to 2.7, radial reveal `r < v * 1.2` skipped, global alpha fades over the last 30%. Faint teal core glow. No per-tile context rotation, no layout reads in the draw loop.
- New `src/components/<OldTransition>.tsx` (removed in the dissolve task): canvas overlay inside `.story-card` (`aria-hidden="true"`, `pointer-events: none`, z-index 4). Backing store = CSS size × min(DPR, 2); `ResizeObserver` rebuilds the grid and completes any run immediately on resize. One rAF loop per run; calls `onMid(target)` once at t = 0.5, clears the canvas and calls `onDone` at t ≥ 1; cancels on unmount/run change.
- `HomeStory.tsx`: desired slide from scroll, shown slide swapped at the midpoint. First paint never runs a transition. Minimum 180ms between starts; a new scroll index mid-flight is held and retargeted once the flight ends; `document.hidden` swaps immediately; reduced motion never arms the deck or runs a transition. While a run is active the old `data-transition` attribute disables the slide opac/transform transition so the swap is instant under the canvas.
- Checks (Playwright-free CDP at 1440 and 390): mid-transition swap at slide 2, Phase A / 50% / Phase B screenshots, canvas cleared after run, rAF idle after the transition and after rapid retarget (0 extra callbacks), rapid back/forward ends on the newest slide, canvas `aria-hidden="true"` + `pointer-events: none`, all three slide headings in `innerText` in every state.

## Family focus — Pass 4 hardening

- Verified on the final Pass 3 build: 0 focusable elements inside `.home-story`; Tab walk header → closing CTA stops on buttons/links/disclosure all with the 3px `--focus` ring and ≥48px height; reduced motion: deck not armed, pin static, slides static, all three figures visible, old transition canvas `display: none`, headings full ink on first char; no-JS: three static slides with SVG figures, hero fallback visible; DPR cap 2 and no idle rAF.
- Optional hero-stage and CTA transitions from §4.4 were left out on purpose: the hero already redraws its canvas scene on every scroll frame, and a second transition there competes with the story transition. The story transition stays the only one.

## Family focus — Pass 5 other screens sanity

- Looked at Setup, Practice (step 1 and step 4 in guided mode), Review and Notes at 1440 and 390 after the copy edits.
- Fixed: the longer hero lede pushed the hero small print over the inhaler on 390px, so `.hero-small` is hidden on phones (`max-width: 767px`) like the existing short-screen rule; both lines repeat word for word in the closing CTA. Practice helper line set to 13px so it stays compact on 390.
- Everything else wrapped cleanly: Setup helper, Review helper, Notes parent line, the new step summaries. Guided walk still makes 0 `getUserMedia` calls and `SAFETY_TEXT` is exact on Home, Setup, Review and Notes.

## Family focus — Taste rounds

### Round 1
- (a) Weak spots: the story helper line ("Stay in view…", "Count out loud…") used `--faint` at 14px, below 4.5:1 on the dark card; the 320 chip rows sat tight above the counter.
- (b) Fix: `.story-helper` colour changed from `--faint` to `--mute` (same size/line-height). Tried a small chip gap bump on short screens and kept the existing 6px gap (no change).
- (c) Keep: helper line now meets contrast, spacing unchanged.

### Round 2
- (a) Weak spots: with the copy left-aligned in a 720px column under a centred graphic, the slide felt lopsided on desktop; the 390 view kept the whole block pushed left.
- (b) Idea (brief §3.1): centre the copy inside the column — `text-align: center` on `.story-copy`, auto margins on `.story-para`, centred ticks/verdict chips and stats.
- (c) Keep: centred copy column. Checked 1440, 900, 390, 320: no overflow, counter still bottom-right, chips wrap cleanly.

### Round 3
- (a) Weak spots: the deck had no visible "slide count" cue beyond the `01 / 03` text; the bottom-right corner felt a little bare on desktop.
- (b) Idea 4 from the menu: three 18×3px bars beside the counter (`.story-foot`, `.story-prog`, active bar in ink), matching the hero's `.hero-prog`, per slide.
- (c) Keep: the bars read as a slide deck cue and fit in the existing footer row at 1440, 900, 390, 320 with no overflow or overlap.

### Round 4
- (a) Weak spots: at the end of the earlier transition the new slide landed flat; the swap to the new graphic had no small settle.
- (b) Idea 3 from the menu: `story-settle` 220ms scale 0.96 → 1 on the active `.story-figure`, matched only when `.story-card` is not running a transition and the user has no reduced-motion preference. Checked: starts right after the old `data-transition` clears, ends at scale 1, zero animations under reduced motion.
- (c) Keep: the settle; subtle, starts under the clearing canvas and reads as the new slide arriving.

### Round 5
- (a) Weak spots: None. Checked fresh 1440, 900, 390, 320 story slides: centred graphic, centred copy band at the bottom, progress bars and counter inside the card, no overlap or clipping.
- (b) None added.
- (c) Keep: centred copy column, progress bars, settle.

### Round 6
- (a) Weak spots: None. Fresh 1440, 900, 390, 320 story slides after the round 4 settle: slide 1, 2 and 3 all balanced; 320×640 keeps the chips and footer inside the card.
- (b) None added.
- (c) Keep: everything from rounds 1–4. Two clean rounds in a row (5 and 6); taste rounds stop.

## Family focus — Pass 7 final gate

- Gates on the final build: `npm run typecheck` pass, `npm run lint` pass, `npm test` 22 pass / 0 fail, `npm run build` pass (routes `/`, `/_not-found`, `/dev/replay`, `/notes`).
- Copy exactness: `SAFETY_TEXT` `innerText` equals the source word for word on Home, Setup, Review and Notes; `LABEL_NOTE`, the four limits, the four camera checks, the six step names, the verdict words, `About 2 minutes. Placebo or empty inhaler.`, `No account. No uploads. Video stays in your browser.`, `Preview stays on this device`, `Camera off`, `Guided mode. No camera.`, `Start practice`, `Start camera`, `Use guided mode instead`, `Clear history`, `See how the checks work`, `Camera checks passed` and `I did it` present and unchanged.
- Guided mode: Home → Setup → Guided → 6 steps → Review makes 0 `getUserMedia` calls on the final build.
- Story: 1440×900, 1280×720, 1100×800, 900×700, 768×1024, 390×844, 360×740, 320×640 checked for all three slides. Graphic centred, copy centred at the bottom, figure-to-copy gap 4–12px, no overlap, counter inside the card, no card scrollbar, no page overflow.
- Earlier transition: Phase A / 50% / Phase B frames captured at 1440 and 390; swap at the midpoint; canvas cleared after the run; 0 rAF callbacks while idle after a transition and after a rapid retarget; rapid back/forward ends on the newest slide; `aria-hidden="true"`, `pointer-events: none`, z-index 4; all three slide headings in `innerText` in every state.
- Reduced motion: deck not armed, pin static, slides static, three figures visible, old transition canvas `display: none`, headings full ink on the first char, settle animation `none`. No-JS: three static slides with SVG figures, hero fallback visible, h1 ink.
- Keyboard: Tab walk header → closing CTA; ring on every stop; 0 focusable elements inside `.home-story`; no trap.
- Hygiene: no `console.log`, no `TODO`, no `dark:` variants (only the `dark` palette key in `HeroScene.ts`); no new hex values outside the tokens (`#0b1010` and palette rgba values only); only `src/app/**`, `src/components/**`, `src/content/steps.ts` `summary` lines and `docs/**` touched; temp server on 3001 stopped; `git status` clean; nothing pushed.

## Dissolve story transition — Pass 0 plan

- Goal: replace the earlier transition with a calm, slow dissolve. Outgoing slide fades softly while fine dust lifts off its figure and copy; the new slide fades back in slowly over the dark card. No rotation, spiral, blocks, zoom, sparkles or white flash.
- Files: delete the two old transition files; add `src/components/dissolve.ts` and `src/components/DissolveTransition.tsx`; edit `src/components/HomeStory.tsx`, `src/app/globals.css`, `docs/ui-direction.md`, `docs/ui-worklog.md`.
- State machine: `DissolveRun { id, from, to, duration }`; state `shown`, `leaving`, `cycle`, `run`. Start sets `leaving = from`; `onMid` swaps `shown` to `to`, clears `leaving`, bumps `cycle`; `onDone` clears `run`, `leaving`, releases the lock, retargets if the scroll index moved. Same scroll logic, thresholds, 180ms guard, hidden-tab instant swap, reduced-motion never arms.
- Timeline: 1150ms desktop / 900ms phone. Phase A t 0–0.46: leaving slide opacity 1→0 (~420ms ease-in-out), dust births spread over first 55%. Swap near t 0.46–0.5. Phase C t 0.5–1: incoming opacity 0→1 (~620ms ease-out) with a 6px rise; figure settle 220ms scale 0.96→1 on the incoming slide only.
- Dust: 2D canvas inside `.story-card` (`aria-hidden`, `pointer-events: none`, z-index 4), DPR cap 2, deterministic seeded PRNG. 260–380 particles desktop / 140–200 phone; sizes 1.2–2.8 CSS px with a few up to 3.2; colour mix ~60% ink/body, ~25% mute, ~15% teal/teal-bright; positions 70% from the outgoing figure box, 30% from the copy band; upward lift -18 to -70 px/s with ±8 to ±26 px/s drift and 4–10px sinusoidal curl; life 0.45–0.9s; alpha holds then eases out, size shrinks to ~60%; dt-integrated with 50ms clamp; clearRect each frame; one rAF loop per run; canvas cleared and loop stopped at t = 1.
- CSS: `.story-dissolve` replaces the old canvas rule; `data-dissolve` replaces the old data attribute; base/reduced-motion stay the static stacked fallback; no transitions under reduced motion.
- Then: remove the old transition (Pass 1), DOM cross-fade (Pass 2), dust (Pass 3), hardening (Pass 4), six taste rounds (Passes 5–7), docs (Pass 8), final gate (Pass 9).

## Dissolve story transition — Passes 1–4

- Pass 1: `git rm` the two old transition files; stripped the old transition CSS rules, imports and state from `HomeStory.tsx` and `globals.css`.
- Pass 2: `DissolveRun { id, from, to, duration }` state machine (`shown`, `leaving`, `cycle`, `run`). Outgoing slide fades out 420ms ease-in-out, incoming fades in 620ms ease-out with a 6px rise; settle only on the active figure. 1150ms desktop / 900ms phone, 180ms guard, hidden-tab instant swap, retarget after the run.
- Pass 3: `dissolve.ts` (seeded PRNG, particle field, per-frame draw) and `DissolveTransition.tsx` (DPR-capped canvas, one rAF loop per run, midpoint at 0.47, clear and stop at t = 1). Dust 170 phone / 320 desktop, 70% figure / 30% copy, 60/25/15 ink-body/mute/teal, upward lift with curl, alpha hold then ease out.
- Pass 4: hidden tab finishes at once, ResizeObserver finishes the run and resizes, unmount and new-run cleanup cancel rAF and clear, dt clamped to 50ms, DPR cap 2, canvas hidden unless the deck is armed (so no stray canvas with no JS or reduced motion). Checked 8 viewport sizes (no overlap, counter inside card, no card scrollbar, no page overflow), 0 focusables inside `.home-story`, canvas `aria-hidden="true"` / `pointer-events: none` / z-index 4, all three headings in `innerText`, reduced motion static, no-JS static with 3 figures, guided walk 0 `getUserMedia`, 0 idle rAF after rapid retarget, 22 tests pass.

## Dissolve — taste rounds

### Round 1
- (a) Weak spot: dust sampled the whole SVG bounding box, which spans the card width, so particles scattered like stars across the empty card margins instead of lifting off the drawing.
- (b) Idea (own): clamp the figure sampling rect to the centred square of side `min(w, h)` inside the SVG box (the drawn viewBox area). Copy band unchanged.
- (c) Keep: dust now concentrates over the graphic and the copy band; 1440 and 390 frames show a lifted haze rather than background specks.

### Round 2
- (a) Weak spot: square dust points read as sharp pinpoints or stars in the dark, especially on the phone frames.
- (b) Idea 2 from the menu: switch to soft filled dots (1.3–3.0 px diameter) and lower the alpha caps (ink/body 0.42–0.70, mute 0.38–0.64, teal 0.48–0.70).
- (c) Keep: dots read as fine ash and are calmer than the squares at DPR 1; no frame looks like snow or sparkle.

### Round 3
- (a) Weak spot: the new slide arrived too quickly after the swap; the old `cubic-bezier(0.16, 1, 0.3, 1)` jumped most of the way in the first fifth of the 620 ms fade.
- (b) Idea 7 from the menu: softer fade-in curve `cubic-bezier(0.3, 0.1, 0.2, 1)` for the incoming slide opacity and 6px rise, same 620 ms.
- (c) Keep: at 650 ms the new slide is mid-fade and lands fully by 850 ms; the return reads as slow and soft on 1440 and 390.

### Round 4
- (a) Weak spot: random left/right drift made the dust read as a flat scatter rather than a light liftoff.
- (b) Idea 3 from the menu: a gentle upward-right draught — sideways speed `4–22 px/s` to the right, same lift and curl.
- (c) Keep: the ash now drifts like it is in still air; 1440 frames show a soft plume lifting up and to the right without busy motion.

### Round 5
- (a) Weak spot: the cloud was still a little even and starfield-like across the card, especially on the 1440 frames at the swap.
- (b) Idea (brief §3.2 count floor): reduce the dust count to 270 desktop / 150 phone, keeping the same mix, size and drift.
- (c) Keep: the thinner cloud reads as quiet ash, leaves the dark card visible under it, and is cheaper to draw.

### Round 6
- (a) Weak spots: none. Fresh 1440 and 390 frames at 150/350/500/650/850 ms: old slide fades softly, dust lifts and drifts right, swap shows dark card with dust only, new slide returns slowly, canvas clears.
- (b) None added.
- (c) Keep: rounds 1–5.

### Round 7
- (a) Weak spots: none. Fresh 1440 and 390 frames after round 5: dust is sparse and quiet, the swap sits on the dark card with dust only, the new slide fades back slowly and lands with the figure settle; reverse and rapid scroll play the same dissolve.
- (b) None added.
- (c) Keep: everything from rounds 1–5. Two clean rounds in a row (6 and 7); taste rounds stop.

## Dissolve — Pass 8 docs and Pass 9 final gate

- `docs/ui-direction.md`: story deck section retitled and the old transition paragraphs replaced by the dissolve spec (timeline, fade curves, `DissolveRun`, dust rules, reduced motion and no-JS behaviour).
- `docs/ui-worklog.md`: earlier transition notes reworded to point at the removed transition, so no old-transition name remains; taste rounds 1–7 and this final gate logged.
- Final gates: `npm run typecheck` pass, `npm run lint` pass, `npm test` 22 pass / 0 fail, `npm run build` pass (routes `/`, `/_not-found`, `/dev/replay`, `/notes`).
- Dissolve frames on the final build at 1440×900 and 390×844 for 1→2 and 2→3 (150, 350, 500, 650, 850 ms): old slide fades softly, dust lifts and drifts right, swap shows the dark card with dust only, new slide returns slowly, canvas cleared. Reverse 3→2 and rapid 0→1→2 end on the newest slide, with no stuck `data-leaving`, no double `data-active`, canvas coverage 0 after the run and 0 idle rAF.
- Story layout at 1440×900, 1280×720, 1100×800, 900×700, 768×1024, 390×844, 360×740, 320×640: no overlap, counter inside card, no card scrollbar, no page overflow; phone tiers unchanged.
- Keyboard: 0 focusable elements inside `.home-story`; Tab walk header → closing CTA rings every stop. Canvas `aria-hidden="true"`, `pointer-events: none`, z-index 4. All three slide headings in `innerText` in every state.
- Reduced motion: deck not armed, pin static, 3 static slides, canvas `display: none`, 0 animations, headings full ink. No-JS: 3 stacked slides with SVG figures, canvas hidden, hero fallback intact.
- Copy and guided walk: `SAFETY_TEXT` exact on Home, Setup, Review and Notes; fixed strings unchanged; Home → Setup → Guided → 6 steps → Review makes 0 `getUserMedia` calls. Console: only the favicon 404.
- Hygiene: zero old-transition name matches in `src/` or `docs/`; no new deps, no new hex outside the palette, no `console.log`, no `TODO`; only `src/components/**`, `src/app/globals.css` and `docs/**` touched; temp server on 3001 stopped; `git status` clean; nothing pushed.
