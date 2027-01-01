import Link from "next/link";
import type { ReactNode } from "react";
import { Brand } from "./Brand";

/** One line, 64px tall: brand left, at most one link or control right. Not sticky. */
export function AppHeader({
  right,
  showBrandLink = false,
  onBrandClick,
}: {
  right?: ReactNode;
  showBrandLink?: boolean;
  onBrandClick?: () => void;
}) {
  const brand = showBrandLink ? (
    <Link href="/" className="inline-flex min-h-[48px] items-center no-underline">
      <Brand />
    </Link>
  ) : onBrandClick ? (
    <button
      type="button"
      onClick={onBrandClick}
      className="inline-flex min-h-[48px] items-center rounded-lg text-left"
      aria-label="Back to the Inhaler Coach home screen"
    >
      <Brand />
    </button>
  ) : (
    <Brand />
  );

  return (
    <header className="mx-auto flex min-h-[64px] w-full max-w-[1120px] items-center justify-between gap-4 px-5 sm:px-8 md:px-12">
      {brand}
      {right ? <div className="flex items-center gap-4">{right}</div> : null}
    </header>
  );
}
