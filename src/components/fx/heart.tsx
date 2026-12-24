"use client";

import { useId, useState } from "react";

const HEART = "M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5";
// Two extra waves to the left, so there's always liquid to slide in while it fills.
const WAVE = "M-24 1.500q3-2.500 6 0t6 0 6 0 6 0 6 0 6 0 6 0 6 0V28H-24Z";

/** The favourite heart. It fills from the bottom with a wavy edge, and drains when removed. */
export function Heart({ liked, className }: { liked: boolean; className?: string }) {
  const clip = useId();
  // Only a change sets the waves going, not opening the page.
  const [first] = useState(liked);
  const [changed, setChanged] = useState(false);
  if (liked !== first && !changed) setChanged(true);

  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={className} data-liked={liked || undefined} fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
      <clipPath id={clip}><path d={HEART} /></clipPath>
      <g clipPath={`url(#${clip})`}>
        <g className="heart-liquid">
          <path key={String(liked)} className="heart-wave" data-moving={(changed && liked) || undefined} d={WAVE} transform="translate(0 -1)" fill="currentColor" stroke="none" />
        </g>
      </g>
      <path d={HEART} />
    </svg>
  );
}
