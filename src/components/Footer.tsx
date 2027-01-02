export function AppFooter({ className = "" }: { className?: string }) {
  return (
    <footer
      className={`mx-auto w-full max-w-[1200px] px-5 pb-10 pt-8 sm:px-8 md:px-10 ${className}`}
    >
      <p className="border-t border-line pt-6 text-[14px] leading-[1.5] text-mute">
        A practice aid, not a medical device.
      </p>
    </footer>
  );
}
