"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { mergeRows } from "@/lib/rows";

const FOLD_MS = 280;
export type Result = { ok: true } | { ok: false; error: string };

/** Lets rows fold shut while the server deletes them, and brings one back if that fails. */
export function useDeletableRows<T extends { id: string }>(items: T[]) {
  const [leaving, setLeaving] = useState<{ item: T; index: number }[]>([]);
  const [gone, setGone] = useState<ReadonlySet<string>>(new Set());
  const rows = mergeRows(items, leaving, gone);

  async function remove(item: T, action: () => Promise<Result>): Promise<Result> {
    setLeaving((all) => [...all, { item, index: rows.indexOf(item) }]);
    const [result] = await Promise.all([
      action().catch((): Result => ({ ok: false, error: "Couldn't delete that. Check your connection and try again." })),
      new Promise((resolve) => setTimeout(resolve, FOLD_MS)),
    ]);
    if (result.ok) setGone((all) => new Set(all).add(item.id));
    setLeaving((all) => all.filter((l) => l.item.id !== item.id));
    return result;
  }

  return { rows, remove, isLeaving: (id: string) => leaving.some((l) => l.item.id === id) };
}

/** A list row that folds shut while leaving. */
export function FoldRow({ leaving, children }: { leaving: boolean; children: React.ReactNode }) {
  return (
    <li className="fold" data-leaving={leaving || undefined} inert={leaving}>
      <div>{children}</div>
    </li>
  );
}

/** Keeps keyboard focus in the list: on the next row's delete button, or this one again if it failed. */
async function deleteAndMoveFocus(button: HTMLElement, onDelete: () => Promise<Result>) {
  const row = button.closest("li");
  const list = row?.parentElement;
  const next = row?.nextElementSibling ?? row?.previousElementSibling;
  const hadFocus = button === document.activeElement;
  const result = await onDelete();
  if (!hadFocus || (document.activeElement && document.activeElement !== document.body)) return;
  requestAnimationFrame(() => {
    const target = result.ok ? next : row;
    const buttons = [...(target?.querySelectorAll<HTMLElement>("[data-delete]") ?? [])];
    (buttons.find((b) => b.offsetParent) ?? list)?.focus({ preventScroll: true });
  });
}

/** Swipe left for Delete on touch screens. With a mouse, an ordinary delete button. */
export function SwipeRow({ leaving, label, onDelete, className = "", children }: { leaving: boolean; label: string; onDelete: () => Promise<Result>; className?: string; children: React.ReactNode }) {
  return (
    <FoldRow leaving={leaving}>
      <div className="swipe-track border-b">
        <div className={`swipe-content flex gap-3 ${className}`}>
          {children}
          <button type="button" data-delete aria-label={label} className="mouse-delete grid size-10 shrink-0 place-items-center text-muted-foreground" onClick={(e) => void deleteAndMoveFocus(e.currentTarget, onDelete)}>
            <X className="size-4" />
          </button>
        </div>
        <button type="button" data-delete aria-label={label} className="swipe-delete" onClick={(e) => void deleteAndMoveFocus(e.currentTarget, onDelete)}>Delete</button>
      </div>
    </FoldRow>
  );
}
