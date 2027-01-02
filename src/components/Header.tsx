import Link from "next/link";
import type { ReactNode } from "react";
import { Brand } from "./Brand";

/** Arena header: brand left, links and actions right. */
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
      className="inline-flex min-h-[48px] items-center rounded-sm text-left"
      aria-label="Back to the Inhaler Coach home screen"
    >
      <Brand />
    </button>
  ) : (
    <Brand />
  );

  return (
    <header className="bg-arena text-ink">
      <div className="mx-auto flex min-h-[68px] w-full max-w-[1200px] items-center justify-between gap-3 px-5 py-2 sm:px-8 md:px-10">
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
