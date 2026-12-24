"use client";

import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { X } from "lucide-react";
import { CheckDraw } from "@/components/fx/check-draw";
import { dismissToast, toast, toastStore, type Toast } from "@/lib/toast";

const LIFE_MS = 4500;
const GAP = 8;

/** Stacked like cards, newest in front. Hovering, focusing or tapping spreads them and stops the clock. */
export function Toaster() {
  const toasts = useSyncExternalStore(toastStore.subscribe, toastStore.get, toastStore.getServer);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [tapped, setTapped] = useState(false);
  const region = useRef<HTMLElement>(null);
  const spread = toasts.length > 0 && (hovered || focused || tapped);

  // Heights differ when a message wraps, so the spread is measured.
  useLayoutEffect(() => {
    let offset = 0;
    region.current?.querySelectorAll<HTMLElement>(".toast").forEach((card) => {
      card.style.setProperty("--offset", String(offset));
      if (!("leaving" in card.dataset)) offset += card.offsetHeight + GAP;
    });
  }, [toasts]);

  useEffect(() => {
    if (!tapped) return;
    const close = (e: PointerEvent) => {
      if (!region.current?.contains(e.target as Node)) setTapped(false);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [tapped]);

  const shown = toasts.filter((t) => !t.leaving);
  return (
    <>
      <p role="status" className="sr-only">{shown[0]?.message}</p>
      <section
        ref={region}
        aria-label="Notifications"
        className="toasts"
        data-spread={spread || undefined}
        onPointerEnter={(e) => { if (e.pointerType === "mouse") setHovered(true); }}
        onPointerLeave={() => setHovered(false)}
        onPointerDown={(e) => { if (e.pointerType !== "mouse") setTapped(true); }}
        onFocus={() => setFocused(true)}
        onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setFocused(false); }}
      >
        {toasts.map((t) => (
          <Card key={t.id} toast={t} depth={t.leaving ? Math.min(2, toasts.indexOf(t)) : shown.indexOf(t)} paused={spread} onGone={() => { if (shown.length <= 1) { setHovered(false); setFocused(false); setTapped(false); } }} />
        ))}
      </section>
    </>
  );
}

function Card({ toast: t, depth, paused, onGone }: { toast: Toast; depth: number; paused: boolean; onGone: () => void }) {
  const left = useRef(LIFE_MS);
  const [undoing, setUndoing] = useState(false);

  useEffect(() => {
    if (paused || undoing || t.leaving) return;
    const started = Date.now();
    const timer = setTimeout(() => dismissToast(t.id), left.current);
    return () => {
      clearTimeout(timer);
      left.current = Math.max(1000, left.current - (Date.now() - started));
    };
  }, [paused, undoing, t.leaving, t.id]);

  function close() {
    onGone();
    dismissToast(t.id);
  }

  return (
    <div className="toast" data-front={depth === 0 || undefined} data-leaving={t.leaving || undefined} style={{ "--depth": depth, zIndex: 10 - depth } as React.CSSProperties}>
      <CheckDraw />
      <p className="min-w-0 flex-1 py-2">{t.message}</p>
      {t.undo && (
        <button
          type="button"
          disabled={undoing}
          className="min-h-11 px-2 font-medium underline underline-offset-4"
          onClick={async () => {
            setUndoing(true);
            const res = await t.undo!().catch(() => ({ ok: false as const, error: "Couldn't undo that." }));
            close();
            toast(res.ok ? "Undone." : res.error);
          }}
        >
          Undo
        </button>
      )}
      <button type="button" aria-label="Dismiss" className="grid size-11 shrink-0 place-items-center text-muted-foreground" onClick={close}>
        <X className="size-4" />
      </button>
    </div>
  );
}
