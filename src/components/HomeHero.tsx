"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "./Button";
import { EyeIcon } from "./glyphs";
import { drawHeroScene, sizeHeroCanvas } from "./HeroScene";
import { RevealHeading } from "./RevealHeading";

const CAPTIONS = [
  "Step 1 of 6 · Shake the inhaler together.",
  "Step 2 of 6 · Your child breathes out, away from the inhaler.",
  "Step 3 of 6 · Lips sealed, inhaler upright.",
  "Step 4 of 6 · Press and breathe in slowly.",
];

function BubbleGlyph({ stage }: { stage: number }) {
  return (
    <svg
      viewBox="0 0 20 20"
      width="20"
      height="20"
      aria-hidden="true"
      focusable="false"
      fill="none"
      stroke="var(--teal-bright)"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {stage === 0 ? (
        <>
          <rect x="7" y="2.5" width="6" height="7" rx="1.5" />
          <path d="M5.5 9.5h9v5h-9zM7 14.5h6v3H7z" />
        </>
      ) : null}
      {stage === 1 ? <path d="M4 5v10M10 3v14M16 5v10" /> : null}
      {stage === 2 ? (
        <path d="M2.5 10h4M8 6.5c2 1.4 2 5.6 0 7M12 4.5c3.4 2.4 3.4 8.6 0 11M15.5 6.5c1.6 1.4 1.6 5.6 0 7" />
      ) : null}
      {stage === 3 ? <path d="M4 10.5l4 4 8-9" /> : null}
    </svg>
  );
}

/** Static stage-4 frame behind the canvas, so the card still shows an illustration without JS. */
function HeroFallback() {
  return (
    <svg
      viewBox="0 0 400 360"
      aria-hidden="true"
      focusable="false"
    >
      <circle
        cx="200"
        cy="186"
        r="118"
        fill="none"
        stroke="var(--line2)"
        strokeWidth="2"
        strokeDasharray="2 9"
      />
      <g stroke="var(--line)" strokeWidth="1">
        <line x1="60" y1="322" x2="340" y2="322" />
        <line x1="80" y1="322" x2="80" y2="330" />
        <line x1="200" y1="322" x2="200" y2="330" />
        <line x1="320" y1="322" x2="320" y2="330" />
      </g>
      <g fill="none" stroke="var(--teal)" strokeWidth="2" strokeLinecap="round">
        <path d="M282 250c18-10 32-10 44-2" />
        <path d="M286 262c16-3 28 0 38 8" />
        <path d="M284 274c12 3 22 8 28 16" />
      </g>
      <rect x="180" y="78" width="40" height="86" rx="6" fill="var(--box)" stroke="var(--line2)" strokeWidth="2" />
      <rect x="180" y="120" width="40" height="9" fill="var(--red)" />
      <rect x="176" y="158" width="48" height="16" rx="5" fill="var(--box)" stroke="var(--line2)" strokeWidth="2" />
      <rect x="172" y="172" width="56" height="112" rx="16" fill="#1f8578" stroke="var(--teal)" strokeWidth="2" />
      <rect x="182" y="186" width="12" height="64" rx="6" fill="rgba(46,211,194,0.4)" />
      <rect x="214" y="252" width="62" height="30" rx="8" fill="#0a1212" stroke="var(--teal)" strokeWidth="2" />
      <rect x="176" y="284" width="48" height="10" rx="5" fill="var(--box)" stroke="var(--line2)" strokeWidth="2" />
      <circle cx="200" cy="68" r="10" fill="var(--box)" stroke="var(--teal-bright)" strokeWidth="2" />
      <path d="M195.5 68l3 3 6-6.5" fill="none" stroke="var(--teal-bright)" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function HomeHero({ onStart }: { onStart: () => void }) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fallbackRef = useRef<SVGSVGElement | null>(null);
  const stageRef = useRef(0);
  const swapTimerRef = useRef<number | null>(null);
  const [stage, setStage] = useState(0);
  const [caption, setCaption] = useState(CAPTIONS[0]);
  const [captionOut, setCaptionOut] = useState(false);

  useEffect(() => {
    const section = sectionRef.current;
    const canvas = canvasRef.current;
    if (!section || !canvas) return;

    const reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reduced = reduceQuery.matches;
    let dpr = 1;
    let visible = true;
    let rafId = 0;
    let sectionTop = 0;
    let sectionHeight = 1;
    let stopped = false;

    const hideFallback = () => {
      if (fallbackRef.current) fallbackRef.current.style.display = "none";
    };

    const setStageIfNeeded = (next: number) => {
      if (next === stageRef.current) return;
      stageRef.current = next;
      setStage(next);
      if (reduced) {
        setCaption(CAPTIONS[next]);
        return;
      }
      setCaptionOut(true);
      if (swapTimerRef.current !== null) window.clearTimeout(swapTimerRef.current);
      swapTimerRef.current = window.setTimeout(() => {
        setCaption(CAPTIONS[next]);
        setCaptionOut(false);
      }, 200);
    };

    const measure = () => {
      const rect = section.getBoundingClientRect();
      sectionTop = rect.top + window.scrollY;
      sectionHeight = rect.height;
      if (sizeHeroCanvas(canvas, 2)) {
        dpr = canvas.width / Math.max(1, canvas.clientWidth);
      }
    };

    const progressNow = () => {
      const scrollable = sectionHeight - window.innerHeight;
      if (scrollable <= 0) return 0;
      return Math.min(1, Math.max(0, (window.scrollY - sectionTop) / scrollable));
    };

    const stageFor = (p: number) => (p < 0.25 ? 0 : p < 0.5 ? 1 : p < 0.75 ? 2 : 3);

    const tick = (now: number) => {
      rafId = 0;
      if (stopped || reduced) return;
      const p = progressNow();
      drawHeroScene(canvas, p, now, dpr);
      hideFallback();
      setStageIfNeeded(stageFor(p));
      schedule();
    };

    const schedule = () => {
      if (stopped || reduced || rafId || !visible || document.hidden) return;
      rafId = requestAnimationFrame(tick);
    };

    const drawStatic = () => {
      const p = reduced ? 1 : progressNow();
      drawHeroScene(canvas, p, 0, dpr);
      hideFallback();
      setStageIfNeeded(reduced ? 3 : stageFor(p));
    };

    measure();
    drawStatic();

    const onScroll = () => {
      schedule();
    };

    const onResize = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      measure();
      drawStatic();
      schedule();
    };

    const onVisibility = () => {
      if (document.hidden) {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else {
        schedule();
      }
    };

    const onReduceChange = () => {
      reduced = reduceQuery.matches;
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      measure();
      drawStatic();
      schedule();
    };

    let observer: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            visible = entry.isIntersecting;
          }
          if (visible) {
            schedule();
          } else if (rafId) {
            cancelAnimationFrame(rafId);
            rafId = 0;
          }
        },
        { threshold: 0 },
      );
      observer.observe(section);
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    document.addEventListener("visibilitychange", onVisibility);
    reduceQuery.addEventListener("change", onReduceChange);
    schedule();

    return () => {
      stopped = true;
      if (rafId) cancelAnimationFrame(rafId);
      if (swapTimerRef.current !== null) window.clearTimeout(swapTimerRef.current);
      if (observer) observer.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onVisibility);
      reduceQuery.removeEventListener("change", onReduceChange);
    };
  }, []);

  return (
    <section ref={sectionRef} className="hero-pano" aria-label="Inhaler Coach">
      <div className="hero-pin">
        <div className="hero-card">
          <svg
            ref={fallbackRef}
            className="hero-fallback"
            viewBox="0 0 400 360"
            aria-hidden="true"
            focusable="false"
          >
            <HeroFallback />
          </svg>
          <canvas ref={canvasRef} className="hero-canvas" aria-hidden="true" />
          <div className="hero-grid" aria-hidden="true" />
          <div className="hero-fade" aria-hidden="true" />
          <div className="hero-plate" aria-hidden="true" />
          <p className="hero-plate-label" aria-hidden="true">
            Inhaler Coach / 01
          </p>

          <div className="hero-copy">
            <p className="mono-label inline-flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-teal" />
              For parents and children
            </p>

            <RevealHeading
              as="h1"
              accent="Get the step right."
              className="hero-title mt-5 text-[clamp(38px,6.4vw,60px)] font-medium leading-[1.02] tracking-[-0.035em] text-ink"
            >
              {"Learn it together.\nGet the step right."}
            </RevealHeading>

            <p className="hero-lede mt-5 max-w-[52ch] text-[17px] leading-[1.55] text-body sm:text-[18px]">
              A practice coach for parents and children. Your child does the steps; the coach
              checks what the camera and microphone can see and gives you{" "}
              <em className="stix-em text-ink">one clear fix</em> to practise together.
            </p>

            <div className="hero-actions mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Button size="lg" onClick={onStart} className="w-full sm:w-auto">
                Start practice
              </Button>
              <a href="#what-it-checks" className="btn btn-secondary btn-lg w-full sm:w-auto">
                See how the checks work
              </a>
            </div>

            <div className="hero-small">
              <p className="mt-6 text-[14px] leading-[1.5] text-mute">
                About 2 minutes. Placebo or empty inhaler.
              </p>
              <p className="mt-1.5 flex items-start gap-2 text-[14px] leading-[1.5] text-mute">
                <EyeIcon className="mt-0.5 h-4 w-4 shrink-0 text-teal" />
                No account. No uploads. Video stays in your browser.
              </p>
            </div>
          </div>

          <div className="hero-bub" aria-live="polite">
            <span className="hero-bub-icon" aria-hidden="true">
              <BubbleGlyph stage={stage} />
            </span>
            <span className={`hero-bub-text${captionOut ? " out" : ""}`}>{caption}</span>
          </div>

          <div className="hero-prog" aria-hidden="true">
            {[0, 1, 2, 3].map((index) => (
              <b key={index} className={index <= stage ? "on" : undefined} />
            ))}
          </div>

          <div className={`hero-cue${stage > 0 ? " off" : ""}`} aria-hidden="true">
            <span>Scroll</span>
            <i />
          </div>
        </div>
      </div>
    </section>
  );
}
