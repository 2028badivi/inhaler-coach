import Link from "next/link";
import type { ReactNode } from "react";
import { Brand } from "./Brand";

/** Sticky 64px dark glass nav: brand left, links and actions right. */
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
    <header className="sticky top-0 z-40 border-b border-line bg-[rgba(7,10,10,0.78)] backdrop-blur-[12px]">
      <div className="mx-auto flex min-h-[64px] w-full max-w-[1200px] items-center justify-between gap-3 px-5 sm:px-8 md:px-10">
        {brand}
        {right ? (
          <div className="flex min-w-0 flex-wrap items-center justify-end gap-x-3 gap-y-1 sm:gap-x-5">
            {right}
          </div>
        ) : null}
      </div>
    </header>
  );
}
