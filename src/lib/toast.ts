// Confirmations, shown by <Toaster />. Call toast() from any client component.
export interface Toast {
  id: number;
  message: string;
  undo?: () => Promise<{ ok: true } | { ok: false; error: string }>;
  leaving: boolean;
}

const MAX = 3;
const EXIT_MS = 200;
let toasts: Toast[] = [];
let nextId = 0;
const listeners = new Set<() => void>();

function set(next: Toast[]) {
  toasts = next;
  listeners.forEach((listener) => listener());
}

/** Newest first. Pass undo only when the action can really be reversed. */
export function toast(message: string, undo?: Toast["undo"]) {
  set([{ id: ++nextId, message, undo, leaving: false }, ...toasts]);
  toasts.filter((t) => !t.leaving).slice(MAX).forEach((t) => dismissToast(t.id));
}

export function dismissToast(id: number) {
  if (!toasts.some((t) => t.id === id && !t.leaving)) return;
  set(toasts.map((t) => (t.id === id ? { ...t, leaving: true } : t)));
  setTimeout(() => set(toasts.filter((t) => t.id !== id)), EXIT_MS);
}

const EMPTY: Toast[] = [];
export const toastStore = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  get: () => toasts,
  getServer: () => EMPTY,
};
