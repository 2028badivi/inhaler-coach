"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";

type HeadingTag = "h1" | "h2" | "h3";

interface Segment {
  text: string;
  accent: boolean;
}

function splitAccent(text: string, accent?: string): Segment[] {
  if (!accent) return [{ text, accent: false }];
  const index = text.indexOf(accent);
  if (index < 0) return [{ text, accent: false }];
  const segments: Segment[] = [];
  if (index > 0) segments.push({ text: text.slice(0, index), accent: false });
  segments.push({ text: accent, accent: true });
  const rest = text.slice(index + accent.length);
  if (rest) segments.push({ text: rest, accent: false });
  return segments;
}

/**
 * Heading that fills in letter by letter when it enters the view.
 * The DOM text content is always the plain heading text, and without
 * JavaScript or with reduced motion the heading renders as plain ink.
 */
export function RevealHeading({
  as,
  children,
  accent,
  className = "",
  accentClassName = "display-em",
}: {
  as: HeadingTag;
  children: string;
  /** Phrase inside `children` to wrap in the serif accent span. */
  accent?: string;
  className?: string;
  accentClassName?: string;
}) {
  const ref = useRef<HTMLHeadingElement | null>(null);
  const text = children;
  const segments = splitAccent(text, accent);

  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (typeof IntersectionObserver === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    node.classList.add("armed");
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("in");
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.45 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  let charIndex = 0;
  const content: ReactNode[] = [];

  segments.forEach((segment, segmentIndex) => {
    const spans = Array.from(segment.text).map((char, i) => {
      const delay = Math.min(charIndex * 14, 180);
      charIndex += 1;
      return (
        <span
          key={`${segmentIndex}-${i}`}
          className="ch"
          style={{ transitionDelay: `${delay}ms` }}
        >
          {char}
        </span>
      );
    });
    if (segment.accent) {
      content.push(
        <span key={`seg-${segmentIndex}`} className={`rv-em ${accentClassName}`}>
          {spans}
        </span>,
      );
    } else {
      content.push(...spans);
    }
  });

  const props = {
    ref,
    className: `rv-head ${className}`,
    "aria-label": text,
  };

  if (as === "h1") return <h1 {...props}>{content}</h1>;
  if (as === "h2") return <h2 {...props}>{content}</h2>;
  return <h3 {...props}>{content}</h3>;
}
