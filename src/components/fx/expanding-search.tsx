"use client";

import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Search } from "lucide-react";

/** A magnifier that opens into the search box, and folds away again if left empty. */
export function ExpandingSearch({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  const [opened, setOpened] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  // A search kept from before, or set from outside, is never hidden.
  const open = opened || value !== "";

  return (
    <div role="search" className="search-box" data-open={open || undefined}>
      <button
        ref={button}
        type="button"
        aria-label={open ? "Focus search" : label}
        aria-expanded={open}
        tabIndex={open ? -1 : 0}
        onClick={() => {
          // Phones only bring up the keyboard if the box is focused within the tap itself.
          flushSync(() => setOpened(true));
          input.current?.focus();
        }}
      >
        <Search className="size-4 text-muted-foreground" />
      </button>
      <input
        ref={input}
        type="search"
        aria-label={label}
        placeholder="Search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={() => setOpened(false)}
        onKeyDown={(e) => {
          if (e.key !== "Escape") return;
          e.preventDefault();
          if (value) return onChange("");
          flushSync(() => setOpened(false));
          button.current?.focus();
        }}
      />
    </div>
  );
}
