"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
import { saveTheme } from "@/lib/actions/records";
import { inkFrames } from "@/lib/ink";
import { ROOM_COLOR } from "@/lib/theme";

function subscribeToTheme(listener: () => void) {
  const observer = new MutationObserver(listener);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => observer.disconnect();
}

/** Spreads the new theme from a point like ink. Switches at once where that isn't supported or wanted. */
function wipe(x: number, y: number, change: () => void) {
  const root = document.documentElement;
  if (!document.startViewTransition || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return change();

  root.classList.add("theme-switching");
  const transition = document.startViewTransition(async () => {
    change();
    // Lets the toggle's own icon update before the new look is captured.
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
  transition.ready
    .then(() => root.animate({ clipPath: inkFrames(x, y, window.innerWidth, window.innerHeight) }, { duration: 900, pseudoElement: "::view-transition-new(root)" }))
    .catch(() => {});
  transition.finished.finally(() => root.classList.remove("theme-switching"));
}

/** Dark is the default. The choice is kept on this device, and an inline script in the root layout applies it before first paint. */
export function ThemeToggle() {
  const dark = useSyncExternalStore(subscribeToTheme, () => document.documentElement.classList.contains("dark"), () => true);

  function toggle(e: React.MouseEvent<HTMLButtonElement>) {
    const next = !dark;
    const icon = e.currentTarget.firstElementChild!.getBoundingClientRect();
    wipe(icon.x + icon.width / 2, icon.y + icon.height / 2, () => document.documentElement.classList.toggle("dark", next));
    window.localStorage.setItem("vitrine.theme", next ? "dark" : "light");
    void saveTheme(next ? "dark" : "light");
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", ROOM_COLOR[next ? "dark" : "light"]);
  }

  return (
    <button type="button" aria-label={dark ? "Switch to light mode" : "Switch to dark mode"} className="inline-flex h-11 items-center gap-2 text-sm text-muted-foreground hover:text-foreground" onClick={toggle}>
      {dark ? <Sun className="size-4" strokeWidth={1.5} /> : <Moon className="size-4" strokeWidth={1.5} />}
      {dark ? "Light mode" : "Dark mode"}
    </button>
  );
}
