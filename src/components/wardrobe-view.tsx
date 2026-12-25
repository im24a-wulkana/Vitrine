"use client";

import { useMemo, useOptimistic, useState, useTransition } from "react";
import Link from "next/link";
import { CaseNotice } from "@/components/case-notice";
import { Odometer } from "@/components/fx/odometer";
import { Photo } from "@/components/fx/photo";
import { toast } from "@/lib/toast";
import { Button } from "@/components/ui/button";
import { bulkSetStatus } from "@/lib/actions/items";
import { logWear } from "@/lib/actions/wardrobe";
import { imageFitClass, localDate, money, primaryImage, shortDate } from "@/lib/format";
import { costPerWear, isUnworn } from "@/lib/metrics";

export interface WardrobeItem {
  id: string;
  brand: string;
  name: string;
  buy_price_chf: number;
  buy_date: string | null;
  created_at: string;
  item_images: { url: string; is_primary: boolean; position: number; cutout_url: string | null }[];
  wears: { worn_on: string }[];
}

function lastWorn(item: WardrobeItem): string | null {
  return item.wears.map((w) => w.worn_on).sort().at(-1) ?? null;
}

export function WardrobeView({ items }: { items: WardrobeItem[] }) {
  const today = localDate();
  const [error, setError] = useState<string | null>(null);
  const [, start] = useTransition();

  // A wear shows immediately on tap; the server confirms behind it.
  const [optimistic, toggleOptimistic] = useOptimistic(items, (state, id: string) =>
    state.map((item) => {
      if (item.id !== id) return item;
      const worn = item.wears.some((w) => w.worn_on === today);
      return { ...item, wears: worn ? item.wears.filter((w) => w.worn_on !== today) : [...item.wears, { worn_on: today }] };
    }),
  );

  function tapWorn(id: string) {
    setError(null);
    start(async () => {
      toggleOptimistic(id);
      const res = await logWear(id, today);
      if (!res.ok) setError(res.error);
    });
  }

  function moveToStock(id: string) {
    setError(null);
    start(async () => {
      const res = await bulkSetStatus([id], "in_stock");
      if (!res.ok) return setError(res.error);
      toast("Moved to stock.", () => bulkSetStatus([id], "personal"));
    });
  }

  const sorted = useMemo(
    () => [...optimistic].sort((a, b) => (lastWorn(b) ?? "").localeCompare(lastWorn(a) ?? "") || a.brand.localeCompare(b.brand)),
    [optimistic],
  );
  const unworn = optimistic.filter((i) => isUnworn(lastWorn(i), i.buy_date ?? i.created_at, today));
  const totalWears = optimistic.reduce((sum, i) => sum + i.wears.length, 0);

  return (
    <div className="flex flex-col gap-8">
      <header className="flex items-end justify-between gap-4">
        <h1 className="page-title">Wardrobe</h1>
        <p className="num text-right text-xs text-muted-foreground">{optimistic.length} pieces<br /><Odometer value={totalWears} /> wears</p>
      </header>

      {error && <p role="alert" className="warning text-sm font-medium">{error}</p>}

      {unworn.length > 0 && (
        <section>
          <h2 className="eyebrow border-b pb-2">Not worn in 6+ months. Sell?</h2>
          <ul>
            {unworn.map((item) => {
              const last = lastWorn(item);
              return (
                <li key={item.id} className="flex items-center gap-3 border-b py-2">
                  <Link href={`/items/${item.id}`} className="min-w-0 flex-1">
                    <span className="block truncate text-sm">{item.brand} · {item.name}</span>
                    <span className="num block text-xs text-muted-foreground">{last ? `Last worn ${shortDate(last)}` : "Never worn"}</span>
                  </Link>
                  <Button size="sm" variant="outline" onClick={() => moveToStock(item.id)}>Move to stock</Button>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {sorted.length === 0 ? (
        <CaseNotice title="Nothing kept."><p>What you keep for yourself stands here. Choose Personal when adding an item.</p></CaseNotice>
      ) : (
        <ul className="relics">
          {sorted.map((item) => {
            const image = primaryImage(item.item_images);
            const wornToday = item.wears.some((w) => w.worn_on === today);
            const cpw = costPerWear(item.buy_price_chf, item.wears.length);
            return (
              <li key={item.id} className="flex min-w-0 flex-col">
                <Link href={`/items/${item.id}`}>
                  <div className="frosted case aspect-[3/4]">
                    {image ? <Photo src={image} alt={`${item.brand} ${item.name}`} loading="lazy" className={`size-full ${imageFitClass(item.item_images)}`} /> : <span className="eyebrow grid size-full place-items-center">No photo</span>}
                  </div>
                  <p className="brand mt-3 truncate">{item.brand}</p>
                  <p className="mt-1 truncate text-sm text-muted-foreground">{item.name}</p>
                  <p className="num text-sm text-muted-foreground">
                    <Odometer value={item.wears.length} /> wears · {cpw === null ? "no wears yet" : `${money(cpw)}/wear`}
                  </p>
                </Link>
                <Button type="button" size="sm" variant={wornToday ? "default" : "outline"} aria-pressed={wornToday} className="mt-2 w-full" onClick={() => tapWorn(item.id)}>
                  {wornToday ? "Worn today ✓" : "Worn today"}
                </Button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
