"use client";

import { useCallback, useState } from "react";

type Props = Omit<React.ComponentProps<"img">, "ref"> & { frameClassName?: string };

/** An image that fills its frame, with a shimmer until it arrives. */
export function Photo(props: Props) {
  // Keyed, so a new address starts over.
  return <PhotoFrame key={String(props.src)} {...props} />;
}

function PhotoFrame({ frameClassName = "", alt, ...img }: Props) {
  // Until this runs in the browser the image simply shows, so nothing waits for scripts.
  const [state, setState] = useState<"server" | "loading" | "loaded" | "ready">("server");
  const check = useCallback((node: HTMLImageElement | null) => {
    // Already here, usually from the cache: no shimmer and no fade.
    if (node) setState(node.complete ? "ready" : "loading");
  }, []);
  const done = () => setState((s) => (s === "ready" ? s : "loaded"));

  return (
    <span className={`photo ${frameClassName}`} data-state={state}>
      <img ref={check} alt={alt} onLoad={done} onError={done} {...img} />
    </span>
  );
}
