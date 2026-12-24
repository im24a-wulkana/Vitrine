"use client";

import { useState, useTransition } from "react";
import { SwipeRow, useDeletableRows } from "@/components/fx/deletable-rows";
import { toast } from "@/lib/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { addOffer, deleteOffer, setOfferStatus } from "@/lib/actions/business";
import { money, shortDate } from "@/lib/format";
import type { Offer, Platform } from "@/lib/types";

const STATUSES: [Offer["status"], string][] = [
  ["pending", "Pending"],
  ["accepted", "Accepted"],
  ["declined", "Declined"],
  ["countered", "Countered"],
];

export function OfferLog({ itemId, offers, platforms, canAdd }: { itemId: string; offers: Offer[]; platforms: Platform[]; canAdd: boolean }) {
  const [amount, setAmount] = useState("");
  const [platformId, setPlatformId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const sorted = [...offers].sort((a, b) => b.created_at.localeCompare(a.created_at));

  function run(action: () => Promise<{ ok: true } | { ok: false; error: string }>, then?: () => void) {
    setError(null);
    start(async () => {
      const res = await action();
      if (!res.ok) return setError(res.error);
      then?.();
    });
  }

  const { rows, remove, isLeaving } = useDeletableRows(sorted);

  async function removeOffer(offer: Offer) {
    setError(null);
    const res = await remove(offer, () => deleteOffer(offer.id));
    if (!res.ok) setError(res.error);
    else toast("Offer deleted.");
    return res;
  }

  if (!canAdd && rows.length === 0) return null;

  return (
    <section>
      <h2 className="eyebrow border-b pb-2">Offers</h2>
      {rows.length > 0 && (
        <ul tabIndex={-1} aria-label="Offers" className="text-sm outline-none">
          {rows.map((offer) => (
            <SwipeRow key={offer.id} leaving={isLeaving(offer.id)} label={`Delete offer of ${money(offer.amount_chf)}`} className="items-center py-2" onDelete={() => removeOffer(offer)}>
              <div className="min-w-0 flex-1">
                <p className="num">{money(offer.amount_chf)}</p>
                <p className="truncate text-xs text-muted-foreground">
                  <span className="num">{shortDate(offer.created_at)}</span>{offer.platforms ? ` · ${offer.platforms.name}` : ""}
                </p>
              </div>
              <select aria-label={`Status of offer of ${money(offer.amount_chf)}`} disabled={pending} className="field h-9 w-auto text-sm" value={offer.status} onChange={(e) => run(() => setOfferStatus(offer.id, e.target.value))}>
                {STATUSES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </SwipeRow>
          ))}
        </ul>
      )}
      {canAdd && (
        <form
          className="mt-3 grid grid-cols-[6rem_minmax(0,1fr)_auto] gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (amount === "" || !(Number(amount) >= 0)) return setError("Enter an amount");
            run(
              () => addOffer({ item_id: itemId, platform_id: platformId || null, amount_chf: Number(amount), status: "pending" }),
              () => setAmount(""),
            );
          }}
        >
          <Input aria-label="Offer amount in CHF" inputMode="decimal" placeholder="CHF" className="num" value={amount} onChange={(e) => setAmount(e.target.value.replace(",", "."))} />
          <select aria-label="Offer platform" className="field min-w-0 text-sm" value={platformId} onChange={(e) => setPlatformId(e.target.value)}>
            <option value="">Platform</option>
            {platforms.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <Button type="submit" variant="outline" disabled={pending}>Log</Button>
        </form>
      )}
      {error && <p role="alert" className="mt-1 text-sm font-medium">{error}</p>}
    </section>
  );
}
