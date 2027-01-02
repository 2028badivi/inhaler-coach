import type { ReactNode } from "react";

type HeadingTag = "h1" | "h2" | "h3";

/**
 * Section heading with an optional phrase wrapped in the italic display
 * accent. Line breaks in `children` are kept. Renders plain text and markup,
 * so it works without JavaScript and with reduced motion.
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
  /** Phrase inside `children` to wrap in the italic accent span. */
  accent?: string;
  className?: string;
  accentClassName?: string;
}) {
  const content: ReactNode[] = [];
  const index = accent ? children.indexOf(accent) : -1;
  if (accent && index >= 0) {
    const before = children.slice(0, index);
    const rest = children.slice(index + accent.length);
    if (before) content.push(before);
    content.push(
      <em key="accent" className={accentClassName}>
        {accent}
      </em>,
    );
    if (rest) content.push(rest);
  } else {
    content.push(children);
  }

  const classes = `${className} whitespace-pre-line`.trim();

  if (as === "h1") return <h1 className={classes}>{content}</h1>;
  if (as === "h2") return <h2 className={classes}>{content}</h2>;
  return <h3 className={classes}>{content}</h3>;
}
