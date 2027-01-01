/**
 * Base path for static hosting under a subpath. The GitHub Pages workflow sets
 * NEXT_PUBLIC_BASE_PATH=/inhaler-coach. Local dev leaves it unset, so paths
 * stay at the domain root.
 */
const raw = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export const BASE_PATH = raw.replace(/\/+$/, "");

/** Prefix a site-absolute path such as "/models/manifest.json". */
export function withBasePath(path: string): string {
  return `${BASE_PATH}${path}`;
}
