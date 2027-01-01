"use client";

import { useEffect, useRef, useState } from "react";
import { Chip } from "./Chip";
import { RevealHeading } from "./RevealHeading";

const MONO = 'var(--font-mono), "Geist Mono", monospace';
const SANS = 'var(--font-sans), "Geist", sans-serif';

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

export function HomeStory() {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (typeof IntersectionObserver === "undefined") return;
    const scenes = Array.from(root.querySelectorAll<HTMLElement>("[data-scene]"));
    if (scenes.length === 0) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const index = Number((entry.target as HTMLElement).dataset.scene ?? "0");
            if (Number.isFinite(index)) setActive(index);
          }
        }
      },
      { rootMargin: "-45% 0px -45% 0px", threshold: 0 },
    );
    scenes.forEach((scene) => observer.observe(scene));
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={rootRef} className="home-story" aria-label="How a try works">
      <div className="story-scenes">
        <article className="story-scene" data-scene="0">
          <div className="min-w-0">
            <p className="mono-label inline-flex items-center gap-2">
              <span>01</span>
              <span className="text-mute">— What the camera sees</span>
            </p>
            <RevealHeading
              as="h2"
              accent="not your lungs."
              className="mt-4 text-[clamp(28px,4.6vw,36px)] font-medium leading-[1.08] tracking-[-0.025em] text-ink"
            >
              {"Face the camera,\nnot your lungs."}
            </RevealHeading>
            <p className="mt-4 max-w-[52ch] text-[18px] leading-[1.55] text-mute">
              Your child faces the camera while they practise. It checks four things a camera can
              see.
            </p>
            <p className="mt-2 max-w-[52ch] text-[15px] leading-[1.5] text-faint">
              Stay in view and guide them if they need help.
            </p>
            <div className="mt-6 overflow-hidden rounded-[14px] border border-line">
              <div className="flex items-center justify-between bg-box px-4 py-2.5 font-mono text-[11px] uppercase leading-[1.3] tracking-[0.08em] text-mute">
                <span>The camera checks</span>
                <span className="text-teal">4</span>
              </div>
              <ul>
                {["Shake", "Mouthpiece at your lips", "A breath while you press", "Hold time"].map(
                  (item) => (
                    <li
                      key={item}
                      className="flex items-baseline gap-3 border-t border-line bg-surface px-4 py-3 text-[15px] leading-[1.5] text-body"
                    >
                      <span aria-hidden="true" className="shrink-0 font-mono text-[13px] text-teal">
                        ✓
                      </span>
                      {item}
                    </li>
                  ),
                )}
              </ul>
            </div>
          </div>
        </article>

        <article className="story-scene" data-scene="1">
          <div className="min-w-0">
            <p className="mono-label inline-flex items-center gap-2">
              <span>02</span>
              <span className="text-mute">— What it hears</span>
            </p>
            <RevealHeading
              as="h2"
              accent="then hold."
              className="mt-4 text-[clamp(28px,4.6vw,36px)] font-medium leading-[1.08] tracking-[-0.025em] text-ink"
            >
              {"Press as you breathe in,\nthen hold."}
            </RevealHeading>
            <p className="mt-4 max-w-[52ch] text-[18px] leading-[1.55] text-mute">
              The microphone hears the breath and times the press. These starting values decide a
              pass.
            </p>
            <p className="mt-2 max-w-[52ch] text-[15px] leading-[1.5] text-faint">
              Count out loud with your child.
            </p>
            <dl className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-[14px] border border-line bg-line sm:grid-cols-4">
              {[
                { value: "0.5 s", label: "Press window" },
                { value: "3 s", label: "Breath" },
                { value: "5 s", label: "Hold pass" },
                { value: "10 s", label: "Hold goal" },
              ].map((stat) => (
                <div key={stat.label} className="bg-surface px-4 py-3">
                  <dt className="font-mono text-[11px] uppercase leading-[1.3] tracking-[0.06em] text-mute">
                    {stat.label}
                  </dt>
                  <dd className="mt-1 font-mono text-[22px] font-medium leading-none tracking-[-0.02em] text-ink tabular-nums">
                    {stat.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </article>

        <article className="story-scene" data-scene="2">
          <div className="min-w-0">
            <p className="mono-label inline-flex items-center gap-2">
              <span>03</span>
              <span className="text-mute">— One clear fix</span>
            </p>
            <RevealHeading
              as="h2"
              accent="one fix at a time."
              className="mt-4 text-[clamp(28px,4.6vw,36px)] font-medium leading-[1.08] tracking-[-0.025em] text-ink"
            >
              {"Every step gets a verdict,\none fix at a time."}
            </RevealHeading>
            <p className="mt-4 max-w-[52ch] text-[18px] leading-[1.55] text-mute">
              After each try, you and your child see what passed and what needs practice. Pick one
              fix for the next try, not all of them.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-2">
              <Chip tone="teal">Pass</Chip>
              <Chip tone="amber">Retry</Chip>
              <Chip tone="neutral">Not checked</Chip>
              <Chip tone="neutral">You check this</Chip>
            </div>
          </div>
        </article>
      </div>

      <div className="story-stage">
        <div className="story-frame" data-active={active}>
          <div className="story-layer" data-layer="0">
            <StageCamera />
          </div>
          <div className="story-layer" data-layer="1">
            <StageTimer />
          </div>
          <div className="story-layer" data-layer="2">
            <StageVerdict />
          </div>
          <div
            aria-hidden="true"
            className="absolute bottom-3 right-4 font-mono text-[11px] tracking-[0.08em] text-mute"
          >
            {String(active + 1).padStart(2, "0")} / 03
          </div>
        </div>
      </div>
    </div>
  );
}
