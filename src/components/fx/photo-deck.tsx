"use client";

import { useRef, useState } from "react";
import { Photo } from "@/components/fx/photo";

/**
 * An item's photos. On phones the current one sits in front of its neighbours, using
 * native scroll snapping. On wide screens they stay a plain column, as before.
 */
export function PhotoDeck({ photos }: { photos: { id: string; url: string; alt: string; className: string }[] }) {
  const [current, setCurrent] = useState(0);
  const track = useRef<HTMLDivElement>(null);

  function goTo(index: number) {
    const slide = track.current?.children[Math.max(0, Math.min(photos.length - 1, index))] as HTMLElement | undefined;
    if (!slide || !track.current) return;
    track.current.scrollTo({
      left: slide.offsetLeft - (track.current.clientWidth - slide.offsetWidth) / 2,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    });
  }

  return (
    <section aria-label="Photos" aria-roledescription={photos.length > 1 ? "carousel" : undefined} className="photo-deck -mx-4 md:mx-0">
      <div
        ref={track}
        tabIndex={photos.length > 1 ? 0 : undefined}
        role={photos.length > 1 ? "group" : undefined}
        aria-label={photos.length > 1 ? `Photo ${current + 1} of ${photos.length}. Use the arrow keys to change photo.` : undefined}
        className="no-scrollbar relative flex snap-x snap-mandatory overflow-x-auto px-[11%] outline-offset-[-2px] md:flex-col md:gap-2 md:overflow-visible md:px-0"
        onScroll={(e) => {
          const { scrollLeft, clientWidth, children } = e.currentTarget;
          const middle = scrollLeft + clientWidth / 2;
          const nearest = [...children].findIndex((c) => (c as HTMLElement).offsetLeft + (c as HTMLElement).offsetWidth > middle);
          if (nearest >= 0) setCurrent(nearest);
        }}
        onKeyDown={(e) => {
          const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
          if (!step) return;
          e.preventDefault();
          goTo(current + step);
        }}
      >
        {photos.map((photo, i) => (
          <div key={photo.id} className="relative w-full shrink-0 snap-center" style={{ zIndex: photos.length - Math.abs(i - current) }}>
            <div
              className="deck-card aspect-[3/4] overflow-hidden rounded-lg bg-muted"
              data-current={i === current || undefined}
              style={{ "--offset": Math.sign(i - current), "--pull": "-22%" } as React.CSSProperties}
              onClick={() => { if (i !== current) goTo(i); }}
            >
              <Photo src={photo.url} alt={photo.alt} className={`size-full ${photo.className}`} />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
