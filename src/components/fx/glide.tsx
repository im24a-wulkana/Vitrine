"use client";

import { useLayoutEffect, useRef } from "react";

/**
 * The one marker that slides between tabs. Put it inside the row of tabs, which must
 * be positioned, and give each tab data-glide="on" or "off". Leading and trailing edges
 * have their own timing in CSS, so it stretches on the way.
 */
export function Glide({ active, variant }: { active: string; variant: "line" | "pill" }) {
  const marker = useRef<HTMLSpanElement>(null);
  const last = useRef<{ left: number; right: number } | null>(null);

  useLayoutEffect(() => {
    const el = marker.current;
    const row = el?.parentElement;
    if (!el || !row) return;

    const place = (animate: boolean) => {
      const tab = row.querySelector<HTMLElement>(':scope > [data-glide="on"]');
      el.style.visibility = tab ? "" : "hidden";
      if (!tab) return;
      const left = tab.offsetLeft;
      const right = row.clientWidth - left - tab.offsetWidth;
      const from = last.current;
      if (from && from.left === left && from.right === right) return;
      last.current = { left, right };

      if (animate && from) el.dataset.dir = left > from.left ? "forward" : "back";
      else delete el.dataset.dir;
      el.style.left = `${left}px`;
      el.style.right = `${right}px`;
      if (variant === "pill") {
        el.style.top = `${tab.offsetTop}px`;
        el.style.height = `${tab.offsetHeight}px`;
        el.style.borderRadius = getComputedStyle(tab).borderRadius;
      }
      row.dataset.glideReady = variant;
    };

    place(true);
    const observer = new ResizeObserver(() => place(false));
    observer.observe(row);
    for (const tab of row.querySelectorAll(":scope > [data-glide]")) observer.observe(tab);
    return () => observer.disconnect();
  }, [active, variant]);

  return <span ref={marker} aria-hidden className={`glide glide-${variant}`} />;
}
