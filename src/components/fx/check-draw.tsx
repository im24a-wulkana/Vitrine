/** A tick that draws itself: the ring first, then the mark. */
export function CheckDraw({ className = "size-5" }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={`check-draw shrink-0 ${className}`} fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" pathLength={1} transform="rotate(-90 12 12)" />
      <path d="m7.500 12.500 3 3 6-6.500" pathLength={1} />
    </svg>
  );
}
