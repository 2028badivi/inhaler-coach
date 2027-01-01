/** Shared palette for the flat SVG step drawings. Values come from the CSS tokens. */
export const ILLUSTRATION_COLORS = {
  ink: "var(--ink)",
  soft: "var(--muted)",
  green: "var(--pass)",
  greenDeep: "var(--pass)",
  mint: "var(--pass-soft)",
  amber: "var(--retry)",
  amberSoft: "var(--retry-soft)",
  canister: "var(--line-strong)",
  canisterTop: "var(--card)",
  skin: "var(--retry-soft)",
  shirt: "var(--line-strong)",
  good: "var(--pass)",
  goodSoft: "var(--pass-soft)",
  paper: "var(--card)",
  line: "var(--line)",
  lineStrong: "var(--line-strong)",
  water: "var(--pass)",
} as const;

export const ILLUSTRATION_FONT = "var(--font-sans)";
