"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Chip } from "./Chip";
import { RevealHeading } from "./RevealHeading";

const MONO = 'var(--font-mono), "Geist Mono", monospace';
const SANS = 'var(--font-sans), "Geist", sans-serif';

export interface DissolveRun {
  id: number;
  from: number;
  to: number;
  duration: number;
}

const CAMERA_CHECKS = ["Shake", "Mouthpiece at your lips", "A breath while you press", "Hold time"];

const STATS = [
  { value: "0.5 s", label: "Press window" },
  { value: "3 s", label: "Breath" },
  { value: "5 s", label: "Hold pass" },
  { value: "10 s", label: "Hold goal" },
];

function StageCamera() {
  return (
    <svg viewBox="0 0 460 460" className="h-full w-full" aria-hidden="true" focusable="false">
      {/* Corner brackets */}
      <g fill="none" stroke="var(--teal)" strokeWidth="2">
        <path d="M64 120V80h40" />
        <path d="M356 80h40v40" />
        <path d="M396 340v40h-40" />
        <path d="M104 380H64v-40" />
      </g>
      {/* Head and shoulders */}
      <g fill="none" stroke="var(--line2)" strokeWidth="2">
        <circle cx="230" cy="190" r="46" />
        <path d="M150 330c0-44 36-78 80-78s80 34 80 78" />
      </g>
      {/* Scanning hairline */}
      <g stroke="var(--teal)" strokeWidth="1.5">
        <line x1="96" y1="238" x2="364" y2="238" opacity="0.8" />
        <line x1="96" y1="238" x2="96" y2="246" />
        <line x1="364" y1="238" x2="364" y2="246" />
      </g>
      <text x="86" y="112" fill="var(--mute)" fontFamily={MONO} fontSize="11" letterSpacing="0.08em">
        CAMERA CHECKS
      </text>
      <text x="86" y="340" fill="var(--ink)" fontFamily={MONO} fontSize="48" fontWeight="500">
        4
      </text>
      <text x="86" y="358" fill="var(--mute)" fontFamily={MONO} fontSize="11" letterSpacing="0.06em">
        CHECKS
      </text>
    </svg>
  );
}

function StageTimer() {
  const radius = 118;
  const circumference = 2 * Math.PI * radius;
  const filled = circumference * 0.62;
  return (
    <svg viewBox="0 0 460 460" className="h-full w-full" aria-hidden="true" focusable="false">
      <circle
        cx="230"
        cy="230"
        r={radius}
        fill="none"
        stroke="var(--line2)"
        strokeWidth="2"
        strokeDasharray="2 9"
      />
      <circle
        cx="230"
        cy="230"
        r={radius}
        fill="none"
        stroke="var(--teal)"
        strokeWidth="3"
        strokeLinecap="round"
        strokeDasharray={`${filled} ${circumference}`}
        transform="rotate(-90 230 230)"
      />
      {/* Pass tick at 12 o'clock */}
      <line x1="230" y1="98" x2="230" y2="112" stroke="var(--teal-bright)" strokeWidth="2.5" />
      {/* Breath arcs */}
      <g fill="none" stroke="var(--teal-bright)" strokeWidth="2" strokeLinecap="round">
        <path d="M274 218c22-14 42-14 60-2" />
        <path d="M276 232c18-4 34 0 46 10" />
        <path d="M272 246c13 4 24 10 31 20" />
      </g>
      <text x="230" y="236" textAnchor="middle" fill="var(--ink)" fontFamily={MONO} fontSize="32" fontWeight="500">
        3.0
      </text>
      <text x="230" y="258" textAnchor="middle" fill="var(--mute)" fontFamily={MONO} fontSize="11" letterSpacing="0.08em">
        SECONDS
      </text>
      <text x="86" y="86" fill="var(--mute)" fontFamily={MONO} fontSize="11" letterSpacing="0.08em">
        PRESS &amp; BREATHE
      </text>
      <text x="86" y="394" fill="var(--mute)" fontFamily={MONO} fontSize="11" letterSpacing="0.06em">
        PRESS ±0.5 s · BREATH ≥ 3 s
      </text>
    </svg>
  );
}

function StageVerdict() {
  return (
    <svg viewBox="0 0 460 460" className="h-full w-full" aria-hidden="true" focusable="false">
      <rect
        x="70"
        y="128"
        width="320"
        height="204"
        rx="14"
        fill="var(--surface)"
        stroke="var(--line2)"
        strokeWidth="1.5"
      />
      <line x1="70" y1="132" x2="70" y2="328" stroke="var(--teal)" strokeWidth="4" />
      <rect
        x="98"
        y="152"
        width="72"
        height="28"
        rx="6"
        fill="var(--teal-bg)"
        stroke="var(--teal-line)"
        strokeWidth="1"
      />
      <path
        className="verdict-tick"
        d="M110 166l5 5 10-11"
        fill="none"
        stroke="var(--teal-bright)"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <text x="132" y="171" fill="var(--teal-bright)" fontFamily={MONO} fontSize="11" letterSpacing="0.06em">
        PASS
      </text>
      <text x="98" y="216" fill="var(--ink)" fontFamily={SANS} fontSize="18" fontWeight="600">
        Press as the breath starts.
      </text>
      <text x="98" y="242" fill="var(--mute)" fontFamily={SANS} fontSize="13">
        One fix at a time.
      </text>
      <line x1="98" y1="266" x2="362" y2="266" stroke="var(--line)" strokeWidth="1" />
      <text x="98" y="292" fill="var(--mute)" fontFamily={MONO} fontSize="11" letterSpacing="0.06em">
        BREATH ≥ 3 s · PRESS ±0.5 s
      </text>
      <text x="70" y="112" fill="var(--mute)" fontFamily={MONO} fontSize="11" letterSpacing="0.08em">
        ONE FIX AT A TIME
      </text>
    </svg>
  );
}

function SlideFoot({ index }: { index: number }) {
  return (
    <div className="story-foot">
      <div className="story-prog" aria-hidden="true">
        {[0, 1, 2].map((dot) => (
          <b key={dot} className={dot === index ? "on" : undefined} />
        ))}
      </div>
      <div className="story-counter" aria-hidden="true">
        {String(index + 1).padStart(2, "0")} / 03
      </div>
    </div>
  );
}

export function HomeStory() {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const desiredRef = useRef(0);
  const shownRef = useRef(0);
  const runningRef = useRef(false);
  const lastStartRef = useRef(-Infinity);
  const runIdRef = useRef(0);
  const gapTimerRef = useRef<number | null>(null);
  const syncRef = useRef<() => void>(() => {});
  const [shown, setShown] = useState(0);
  const [leaving, setLeaving] = useState<number | null>(null);
  const [cycle, setCycle] = useState(0);
  const [run, setRun] = useState<DissolveRun | null>(null);

  const showSlide = useCallback((target: number) => {
    if (target === shownRef.current) return;
    shownRef.current = target;
    setShown(target);
    setCycle((value) => value + 1);
  }, []);

  const sync = useCallback(() => {
    const target = desiredRef.current;
    if (runningRef.current || target === shownRef.current) return;
    if (document.hidden) {
      showSlide(target);
      return;
    }
    const wait = 180 - (performance.now() - lastStartRef.current);
    if (wait > 0) {
      if (gapTimerRef.current === null) {
        gapTimerRef.current = window.setTimeout(() => {
          gapTimerRef.current = null;
          syncRef.current();
        }, wait);
      }
      return;
    }
    const from = shownRef.current;
    if (from === target) return;
    runningRef.current = true;
    lastStartRef.current = performance.now();
    runIdRef.current += 1;
    setLeaving(from);
    setRun({
      id: runIdRef.current,
      from,
      to: target,
      duration: window.innerWidth < 900 ? 900 : 1150,
    });
  }, [showSlide]);

  useEffect(() => {
    syncRef.current = sync;
  }, [sync]);

  const handleMid = useCallback((target: number) => {
    setLeaving(null);
    showSlide(target);
  }, [showSlide]);

  const handleDone = useCallback(() => {
    runningRef.current = false;
    setRun(null);
    setLeaving(null);
    // If the scroll index moved during the run, run one more to the newest slide.
    if (desiredRef.current !== shownRef.current) {
      window.setTimeout(() => syncRef.current(), 0);
    }
  }, []);

  // Without the dust canvas the fade still swaps and finishes on time.
  useEffect(() => {
    if (!run) return;
    const mid = window.setTimeout(() => handleMid(run.to), Math.round(run.duration * 0.47));
    const done = window.setTimeout(() => handleDone(), run.duration);
    return () => {
      window.clearTimeout(mid);
      window.clearTimeout(done);
    };
  }, [run, handleMid, handleDone]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    root.classList.add("armed");

    let sectionTop = 0;
    let sectionHeight = 1;
    let rafId = 0;
    let stopped = false;

    const measure = () => {
      const rect = root.getBoundingClientRect();
      sectionTop = rect.top + window.scrollY;
      sectionHeight = rect.height;
    };

    const update = () => {
      rafId = 0;
      if (stopped) return;
      const scrollable = sectionHeight - window.innerHeight;
      const p =
        scrollable > 0
          ? Math.min(1, Math.max(0, (window.scrollY - sectionTop) / scrollable))
          : 0;
      const next = p < 1 / 3 ? 0 : p < 2 / 3 ? 1 : 2;
      if (next !== desiredRef.current) {
        desiredRef.current = next;
        syncRef.current();
      }
    };

    const schedule = () => {
      if (stopped || rafId) return;
      rafId = requestAnimationFrame(update);
    };

    const onResize = () => {
      measure();
      schedule();
    };

    measure();
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", onResize);

    return () => {
      stopped = true;
      if (rafId) cancelAnimationFrame(rafId);
      if (gapTimerRef.current !== null) window.clearTimeout(gapTimerRef.current);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return (
    <div ref={rootRef} className="home-story" aria-label="How a try works">
      <div className="story-pin">
        <div className="story-card" data-dissolve={run ? "true" : undefined}>
          <article
            className="story-slide"
            data-scene="0"
            data-active={shown === 0 ? "true" : undefined}
            data-leaving={leaving === 0 ? "true" : undefined}
          >
            <div className="story-figure">
              <StageCamera />
            </div>
            <div className="story-copy">
              <p className="mono-label story-kicker inline-flex items-center gap-2">
                <span>01</span>
                <span className="text-mute">— What the camera sees</span>
              </p>
              <RevealHeading
                as="h2"
                accent="not your lungs."
                className="story-title mt-2 font-medium leading-[1.08] tracking-[-0.025em] text-ink"
                key={`0-${shown === 0 ? cycle : "off"}`}
              >
                {"Face the camera,\nnot your lungs."}
              </RevealHeading>
              <p className="story-para">
                Your child faces the camera while they practise. It checks four things a camera
                can see.
              </p>
              <p className="story-helper">Stay in view and guide them if they need help.</p>
              <ul className="story-ticks story-data" aria-label="The camera checks">
                {CAMERA_CHECKS.map((item) => (
                  <li key={item} className="story-tick">
                    <span aria-hidden="true" className="story-tick-mark">
                      ✓
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
            <SlideFoot index={0} />
          </article>

          <article
            className="story-slide"
            data-scene="1"
            data-active={shown === 1 ? "true" : undefined}
            data-leaving={leaving === 1 ? "true" : undefined}
          >
            <div className="story-figure">
              <StageTimer />
            </div>
            <div className="story-copy">
              <p className="mono-label story-kicker inline-flex items-center gap-2">
                <span>02</span>
                <span className="text-mute">— What it hears</span>
              </p>
              <RevealHeading
                as="h2"
                accent="then hold."
                className="story-title mt-2 font-medium leading-[1.08] tracking-[-0.025em] text-ink"
                key={`1-${shown === 1 ? cycle : "off"}`}
              >
                {"Press as you breathe in,\nthen hold."}
              </RevealHeading>
              <p className="story-para">
                The microphone hears the breath and times the press. These starting values decide
                a pass.
              </p>
              <p className="story-helper">Count out loud with your child.</p>
              <dl className="story-stats story-data">
                {STATS.map((stat) => (
                  <div key={stat.label} className="story-stat">
                    <dt>{stat.label}</dt>
                    <dd>{stat.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <SlideFoot index={1} />
          </article>

          <article
            className="story-slide"
            data-scene="2"
            data-active={shown === 2 ? "true" : undefined}
            data-leaving={leaving === 2 ? "true" : undefined}
          >
            <div className="story-figure">
              <StageVerdict />
            </div>
            <div className="story-copy">
              <p className="mono-label story-kicker inline-flex items-center gap-2">
                <span>03</span>
                <span className="text-mute">— One clear fix</span>
              </p>
              <RevealHeading
                as="h2"
                accent="one fix at a time."
                className="story-title mt-2 font-medium leading-[1.08] tracking-[-0.025em] text-ink"
                key={`2-${shown === 2 ? cycle : "off"}`}
              >
                {"Every step gets a verdict,\none fix at a time."}
              </RevealHeading>
              <p className="story-para">
                After each try, you and your child see what passed and what needs practice. Pick
                one fix for the next try, not all of them.
              </p>
              <div className="story-verdicts story-data">
                <Chip tone="teal">Pass</Chip>
                <Chip tone="amber">Retry</Chip>
                <Chip tone="neutral">Not checked</Chip>
                <Chip tone="neutral">You check this</Chip>
              </div>
            </div>
            <SlideFoot index={2} />
          </article>
        </div>
      </div>
    </div>
  );
}
