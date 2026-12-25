import Link from "next/link";
import { notFound } from "next/navigation";
import { Delta } from "@/components/delta";
import { PhotoDeck } from "@/components/fx/photo-deck";
import { ItemActions } from "@/components/item-actions";
import { OfferLog } from "@/components/offer-log";
import { WearChart } from "@/components/wear-chart";
import { getCompRows } from "@/lib/sales-data";
import { daysBetween, imageFitClass, localDate, money, shortDate } from "@/lib/format";
import { costPerWear } from "@/lib/metrics";
import { requireUser } from "@/lib/session";
import { MEASUREMENTS, type InventoryItem, type Listing, type Offer, type Platform, type PriceChange, isSampleItem, statusLabel } from "@/lib/types";

type DetailItem = InventoryItem & {
  listings: (Listing & { price_changes: PriceChange[] })[];
  wears: { worn_on: string }[];
  offers: Offer[];
  lots: { id: string; name: string } | null;
};

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { db } = await requireUser();
  const { data } = await db.from("items").select("brand, name").eq("id", id).maybeSingle();
  return { title: data ? `${data.brand} ${data.name}` : "Item" };
}

export default async function ItemPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { db } = await requireUser();
  const [{ data }, { data: platforms }, comps, { data: gotIn }] = await Promise.all([
    db
      .from("items")
      .select("*, item_images(*), listings(*, price_changes(*)), sales(*), wears(worn_on), offers(*, platforms(name)), lots(id, name)")
      .eq("id", id)
      .maybeSingle(),
    db.from("platforms").select("*").order("name"),
    getCompRows(db),
    db.from("sales").select("item_id, sold_at, items(id, brand, name)").eq("traded_for", id).maybeSingle(),
  ]);
  if (!data) notFound();

  const item = data as DetailItem;
  const cameFrom = (gotIn as { sold_at: string; items: { id: string; brand: string; name: string } | null } | null) ?? null;
  const tradedFor = item.sales?.traded_for
    ? ((await db.from("items").select("id, brand, name").eq("id", item.sales.traded_for).maybeSingle()).data as { id: string; brand: string; name: string } | null)
    : null;
  const images = [...item.item_images].sort((a, b) => Number(b.is_primary) - Number(a.is_primary) || a.position - b.position);
  const listings = [...item.listings].sort((a, b) => b.listed_at.localeCompare(a.listed_at));
  const cpw = costPerWear(item.buy_price_chf, item.wears.length);
  const today = localDate();

  const facts: [string, string | null][] = [
    ["Size", item.size],
    ["Subcategory", item.subcategory],
    ["Storage", item.storage_location],
    ["Season", item.seasons.join(", ")],
    ["Occasion", item.occasions.join(", ")],
    ["Color", item.color],
    ["Category", item.category],
    ["Condition", item.condition ? `${item.condition}/10` : null],
    ["Bought", shortDate(item.buy_date)],
    ["From", item.buy_source],
    ["Paid", `${money(item.buy_price)} ${item.buy_currency}`],
    ["Cost in CHF", money(item.buy_price_chf)],
    ["Wears", String(item.wears.length)],
    ["Cost per wear", cpw === null ? null : money(cpw)],
  ];

  return (
    <div className="grid gap-10 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] md:gap-14">
      {images.length === 0 ? (
        <div className="case relic grid aspect-[3/4] w-full place-items-center">No photo</div>
      ) : (
        <PhotoDeck photos={images.map((image) => ({ id: image.id, url: image.url, alt: `${item.brand} ${item.name}`, className: imageFitClass([{ ...image, is_primary: true }]) }))} />
      )}

      <div className="flex flex-col gap-8">
        <div className="placard">
          <h1>
            <span className="brand block text-[2.5rem] leading-[0.95] font-light">{item.brand}</span>
            <span className="mt-2 block text-lg leading-snug">{item.name}</span>
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">{statusLabel(item)}{isSampleItem(item) && ", sample"}</p>
          <dl className="mt-4 border-t pt-2.5">
            {facts.filter(([, v]) => v && v !== "—").map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd className="num">{value}</dd>
              </div>
            ))}
          </dl>
          {item.tags.length > 0 && <p className="mt-2.5 border-t pt-3 text-sm text-muted-foreground">{item.tags.join(", ")}</p>}
          {item.notes && <p className="mt-2.5 border-t pt-3 text-sm whitespace-pre-wrap">{item.notes}</p>}
        </div>

        {item.sales?.kind === "trade" ? (
          <section aria-label="Trade" className="border-t pt-3 text-sm">
            <p className="eyebrow">Traded {shortDate(item.sales.sold_at)}</p>
            <p className="mt-1">
              {tradedFor ? (
                <>For <Link href={`/items/${tradedFor.id}`} className="underline underline-offset-4">{tradedFor.brand} {tradedFor.name}</Link>, which carries its cost of <span className="num">CHF {money(item.sales.item_cost_chf)}</span>.</>
              ) : (
                "What you got for it has since been deleted."
              )}
            </p>
          </section>
        ) : item.sales && (
          <section className="border-y py-4">
            <p className="eyebrow">Sold {shortDate(item.sales.sold_at)} on {item.sales.platform}</p>
            <p className="mt-2"><Delta value={Number(item.sales.net_profit)} className="text-5xl tracking-tight" /></p>
            <dl className="num mt-3 grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
              <dt className="text-muted-foreground">Sold for</dt><dd className="text-right">{money(item.sales.sale_price)}</dd>
              <dt className="text-muted-foreground">Fees</dt><dd className="text-right">−{money(item.sales.fees)}</dd>
              <dt className="text-muted-foreground">Shipping</dt><dd className="text-right">−{money(item.sales.shipping_cost)}</dd>
              <dt className="text-muted-foreground">Cost</dt><dd className="text-right">−{money(item.sales.item_cost_chf)}</dd>
            </dl>
          </section>
        )}

        {cameFrom?.items && (
          <p className="text-sm text-muted-foreground">
            Got in a trade for <Link href={`/items/${cameFrom.items.id}`} className="underline underline-offset-4">{cameFrom.items.brand} {cameFrom.items.name}</Link> on {shortDate(cameFrom.sold_at)}.
          </p>
        )}
        <ItemActions item={item} listings={listings} platforms={(platforms ?? []) as Platform[]} comps={comps} />

        {item.lots && (
          <p className="text-sm text-muted-foreground">
            Part of lot <Link href={`/lots/${item.lots.id}`} className="text-foreground underline underline-offset-4">{item.lots.name}</Link>. Its cost is an equal share of the lot.
          </p>
        )}

        {MEASUREMENTS.some(([key]) => item.measurements[key] !== undefined) && (
          <section>
            <h2 className="eyebrow border-b pb-2">Measurements, cm</h2>
            <dl className="mt-2 grid grid-cols-3 gap-3 text-sm">
              {MEASUREMENTS.filter(([key]) => item.measurements[key] !== undefined).map(([key, label]) => (
                <div key={key}>
                  <dt className="text-xs text-muted-foreground">{label}</dt>
                  <dd className="num">{item.measurements[key]}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}

        <WearChart wears={item.wears} />

        <OfferLog itemId={item.id} offers={item.offers} platforms={(platforms ?? []) as Platform[]} canAdd={item.status !== "sold"} />

        {listings.length > 0 && (
          <section>
            <h2 className="eyebrow border-b pb-2">Listing history</h2>
            <ul className="text-sm">
              {listings.map((l) => (
                <li key={l.id} className="border-b py-2">
                  <div className="flex justify-between gap-2">
                    <span>{l.platform}</span>
                    <span className="num">{l.list_price === null ? "No price" : money(l.list_price)}</span>
                  </div>
                  <p className="num text-xs text-muted-foreground">
                    {shortDate(l.listed_at)} – {l.delisted_at ? shortDate(l.delisted_at) : `open, ${daysBetween(l.listed_at, today)} days`}
                  </p>
                  {l.price_changes
                    .sort((a, b) => b.changed_at.localeCompare(a.changed_at))
                    .map((c) => (
                      <p key={c.id} className="num text-xs text-muted-foreground">
                        {shortDate(c.changed_at)}: {money(c.old_price)} → {money(c.new_price)}
                      </p>
                    ))}
                </li>
              ))}
            </ul>
          </section>
        )}

        <Link href="/closet" className="self-start py-1.5 text-sm underline underline-offset-4">Back to closet</Link>
      </div>
    </div>
  );
}
