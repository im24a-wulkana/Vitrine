"use client";

import { useEffect, useOptimistic, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Heart } from "@/components/fx/heart";
import { Menu, MenuContent, MenuItem, MenuLabel, MenuTrigger } from "@/components/ui/menu";
import { addToOutfit, bulkSetStatus, setFavorite } from "@/lib/actions/items";
import { logWear } from "@/lib/actions/wardrobe";
import { toast } from "@/lib/toast";
import type { ClosetItem, ItemStatus } from "@/lib/types";

type Result = { ok: true } | { ok: false; error: string };

/** Puts items back as they were. Not offered for listed ones, since that isn't only a label. */
export function undoStatus(items: { id: string; status: ItemStatus }[]): (() => Promise<Result>) | undefined {
  const movable = items.filter((i) => i.status !== "sold");
  if (movable.length === 0 || movable.some((i) => i.status === "listed")) return undefined;
  return async () => {
    for (const status of ["personal", "in_stock"] as const) {
      const ids = movable.filter((i) => i.status === status).map((i) => i.id);
      if (ids.length === 0) continue;
      const res = await bulkSetStatus(ids, status);
      if (!res.ok) return res;
    }
    return { ok: true };
  };
}

/** The heart changes on tap; the server confirms behind it. */
export function FavoriteButton({ item, onError }: { item: ClosetItem; onError: (message: string) => void }) {
  const [favorite, setOptimistic] = useOptimistic(item.favorite);
  const [, start] = useTransition();
  return (
    <button
      type="button"
      aria-label={`${item.name} is a favorite`}
      aria-pressed={favorite}
      className="grid size-10 place-items-center text-foreground"
      onClick={() =>
        start(async () => {
          setOptimistic(!favorite);
          const res = await setFavorite(item.id, !favorite);
          if (!res.ok) onError(res.error);
        })
      }
    >
      <Heart liked={favorite} className="size-[18px] drop-shadow" />
    </button>
  );
}

interface ItemMenuProps {
  item: ClosetItem;
  today: string;
  outfits: { id: string; name: string }[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSell: () => void;
  onError: (message: string) => void;
  /** The button it grows out of. */
  children: React.ReactNode;
}

export function ItemMenu({ item, today, outfits, open, onOpenChange, onSell, onError, children }: ItemMenuProps) {
  return (
    <Menu open={open} onOpenChange={onOpenChange}>
      <MenuTrigger asChild>{children}</MenuTrigger>
      <MenuContent>
        <ItemMenuContent item={item} today={today} outfits={outfits} onSell={onSell} onError={onError} />
      </MenuContent>
    </Menu>
  );
}

function ItemMenuContent({ item, today, outfits, onSell, onError }: Pick<ItemMenuProps, "item" | "today" | "outfits" | "onSell" | "onError">) {
  const router = useRouter();
  const [picking, setPicking] = useState(false);
  const firstOutfit = useRef<HTMLDivElement>(null);
  const wornToday = item.wears.some((w) => w.worn_on === today);
  const sold = item.status === "sold";

  // The outfits replace the menu's items, so focus moves to the first of them.
  useEffect(() => {
    if (picking) firstOutfit.current?.focus();
  }, [picking]);

  async function run(action: () => Promise<Result>, done: string, undo?: () => Promise<Result>) {
    const res = await action().catch((): Result => ({ ok: false, error: "That didn't work. Check your connection and try again." }));
    if (res.ok) toast(done, undo);
    else onError(res.error);
  }

  if (picking) {
    return (
      <>
        <MenuLabel>Add to outfit</MenuLabel>
        {outfits.map((outfit, i) => (
          <MenuItem key={outfit.id} ref={i === 0 ? firstOutfit : undefined} onSelect={() => void run(() => addToOutfit(outfit.id, item.id), `Added to ${outfit.name}.`)}>
            <span className="truncate">{outfit.name}</span>
          </MenuItem>
        ))}
        <MenuItem ref={outfits.length === 0 ? firstOutfit : undefined} onSelect={() => router.push(`/outfits?with=${item.id}`)}>New outfit</MenuItem>
      </>
    );
  }

  return (
    <>
      <MenuLabel>{item.brand} · {item.name}</MenuLabel>
      {!sold && (
        <MenuItem onSelect={() => void run(() => logWear(item.id, today), wornToday ? "Wear removed." : "Wear logged.", () => logWear(item.id, today))}>
          {wornToday ? "Remove today's wear" : "Log wear today"}
        </MenuItem>
      )}
      <MenuItem onSelect={() => void run(() => setFavorite(item.id, !item.favorite), item.favorite ? "Removed from favorites." : "Added to favorites.", () => setFavorite(item.id, item.favorite))}>
        {item.favorite ? "Remove from favorites" : "Favorite"}
      </MenuItem>
      {!sold && <MenuItem onSelect={(e) => { e.preventDefault(); setPicking(true); }}>Add to outfit</MenuItem>}
      {(item.status === "in_stock" || item.status === "personal") && (
        <MenuItem onSelect={() => void run(() => bulkSetStatus([item.id], "listed"), "Marked as listed. Add its platform and price on the item page.", undoStatus([item]))}>Mark listed</MenuItem>
      )}
      {!sold && <MenuItem onSelect={onSell}>Mark sold</MenuItem>}
    </>
  );
}
