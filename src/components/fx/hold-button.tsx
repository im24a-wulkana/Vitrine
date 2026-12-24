"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";

const HOLD_MS = 900;

/**
 * For actions that can't be undone: hold the button, Enter or Space until it fills.
 * A screen reader can't hold, so its click confirms straight away.
 */
export function HoldButton({ onConfirm, children, className = "", ...props }: { onConfirm: () => void } & Omit<React.ComponentProps<typeof Button>, "onClick" | "asChild" | "type">) {
  const [holding, setHolding] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  // Whether the click that follows came from a real press, which has had its chance already.
  const pressed = useRef(false);
  const hint = useId();

  useEffect(() => () => clearTimeout(timer.current), []);

  function begin() {
    pressed.current = true;
    setHolding(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      setHolding(false);
      onConfirm();
    }, HOLD_MS);
  }
  function cancel() {
    clearTimeout(timer.current);
    setHolding(false);
  }

  return (
    <Button
      type="button"
      variant="outline"
      aria-describedby={hint}
      className={`hold ${className}`}
      data-holding={holding || undefined}
      onPointerDown={(e) => {
        // VoiceOver sends a pointer with no size, TalkBack one with no pressure. Only Android's
        // can be told apart by pressure: Safari reports none for a real mouse either.
        const { width, height, pressure } = e.nativeEvent;
        const android = /Android/.test(navigator.userAgent);
        pressed.current = false;
        if (android ? width === 1 && height === 1 && pressure === 0 : width === 0 && height === 0) return;
        if (e.button === 0) begin();
      }}
      onPointerUp={cancel}
      onPointerLeave={cancel}
      onPointerCancel={cancel}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if (e.key !== "Enter" && e.key !== " ") return;
        e.preventDefault();
        if (!e.repeat) begin();
      }}
      onKeyUp={(e) => {
        if (e.key !== "Enter" && e.key !== " ") return;
        e.preventDefault();
        cancel();
      }}
      onBlur={cancel}
      onClick={() => {
        if (!pressed.current) onConfirm();
        pressed.current = false;
      }}
      {...props}
    >
      {children}
      <span aria-hidden className="hold-fill">{children}</span>
      <span id={hint} hidden>Press and hold to confirm. This can&apos;t be undone.</span>
    </Button>
  );
}
