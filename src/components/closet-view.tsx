"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore, useTransition } from "react";
import Link from "next/link";
import { ExpandingSearch } from "@/components/fx/expanding-search";
import { Glide } from "@/components/fx/glide";
import { HoldButton } from "@/components/fx/hold-button";
import { Odometer } from "@/components/fx/odometer";
import { Photo } from "@/components/fx/photo";
import { FavoriteButton, ItemMenu, undoStatus } from "@/components/closet-item-controls";
import { toast } from "@/lib/toast";
import { recallClosetView, rememberClosetView } from "@/lib/closet-memory";
import { CheckSquare, Heart as HeartIcon, LayoutGrid, MoreHorizontal, SlidersHorizontal, Table2, X } from "lucide-react";
import { CaseNotice } from "@/components/case-notice";
import { Delta } from "@/components/delta";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { SoldDialog, type SoldTarget } from "@/components/sold-dialog";
import { bulkSetStatus, deleteItems } from "@/lib/actions/items";
import { daysBetween, imageFitClass, localDate, money, primaryImage } from "@/lib/format";
import { costPerWear } from "@/lib/metrics";
import { closetTab, CLOSET_TABS, ITEM_STATUSES, STATUS_LABEL, type ClosetItem, type ClosetTab, type ItemStatus, type Platform, isSampleItem, statusLabel } from "@/lib/types";
import { cn } from "@/lib/utils";

type SortKey = "newest" | "oldest" | "price_high" | "price_low" | "most_worn" | "brand";

interface Filters {
  season: string[];
  occasion: string[];
  color: string[];
  brand: string[];
  status: string[];
  size: string[];
  tag: string[];
  favorites: boolean;
}

const NO_FILTERS: Filters = { season: [], occasion: [], color: [], brand: [], status: [], size: [], tag: [], favorites: false };

function openListing(item: ClosetItem) {
  return item.listings.find((l) => !l.delisted_at) ?? null;
}

function soldTarget(item: ClosetItem): SoldTarget {
  const l = openListing(item);
  return { id: item.id, brand: item.brand, name: item.name, buy_price_chf: item.buy_price_chf, platform: l?.platform, list_price: l?.list_price };
}

function unique(values: (string | null | undefined)[]): string[] {
  return [...new Set(values.filter(Boolean) as string[])].sort((a, b) => a.localeCompare(b));
}

const iconButton = "grid size-11 place-items-center rounded-lg data-[active=true]:bg-(image:--metal) data-[active=true]:text-(--metal-ink)";

const VIEW_KEY = "vitrine.closetView";
const viewListeners = new Set<() => void>();
function subscribeToView(listener: () => void) {
  viewListeners.add(listener);
  return () => {
    viewListeners.delete(listener);
  };
}

export function ClosetView({ items, platforms, outfits, unwornCount }: { items: ClosetItem[]; platforms: Platform[]; outfits: { id: string; name: string }[]; unwornCount: number }) {
  const savedView = useSyncExternalStore(subscribeToView, () => window.localStorage.getItem(VIEW_KEY), () => null);
  const view: "grid" | "table" = savedView === "table" ? "table" : "grid";
  const [remembered] = useState(() => recallClosetView<{ query: string; tab: ClosetTab; filters: Filters; sort: SortKey }>());
  const [query, setQuery] = useState(remembered?.query ?? "");
  const [tab, setTab] = useState<ClosetTab>(remembered?.tab ?? "All");
  const [filters, setFilters] = useState<Filters>(remembered?.filters ?? NO_FILTERS);
  const [sort, setSort] = useState<SortKey>(remembered?.sort ?? "newest");
  useEffect(() => rememberClosetView({ query, tab, filters, sort }), [query, tab, filters, sort]);
  const [filterOpen, setFilterOpen] = useState(false);
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [menuId, setMenuId] = useState<string | null>(null);
  const [selling, setSelling] = useState<SoldTarget | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [pending, start] = useTransition();

  // Long press opens the item menu. A press that fired must not also follow the link.
  const pressTimer = useRef<number | null>(null);
  const longPressed = useRef(false);
  const startPress = (item: ClosetItem) => {
    longPressed.current = false;
    pressTimer.current = window.setTimeout(() => {
      longPressed.current = true;
      navigator.vibrate?.(10);
      setMenuId(item.id);
    }, 450);
  };
  const cancelPress = () => {
    if (pressTimer.current) window.clearTimeout(pressTimer.current);
  };

  function changeView(next: "grid" | "table") {
    window.localStorage.setItem(VIEW_KEY, next);
    viewListeners.forEach((listener) => listener());
  }

  const options = useMemo(
    () => ({
      season: unique(items.flatMap((i) => i.seasons)),
      occasion: unique(items.flatMap((i) => i.occasions)),
      color: unique(items.flatMap((i) => [i.color, ...i.colors])),
      brand: unique(items.map((i) => i.brand)),
      status: [...ITEM_STATUSES] as string[],
      size: unique(items.map((i) => i.size)),
      tag: unique(items.flatMap((i) => i.tags)),
    }),
    [items],
  );

  const activeFilters =
    Object.values(filters).reduce((n, v) => n + (Array.isArray(v) ? v.length : v ? 1 : 0), 0);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matches = (wanted: string[], values: (string | null)[]) => wanted.length === 0 || wanted.some((w) => values.includes(w));
    const filtered = items.filter((i) => {
      if (tab !== "All" && closetTab(i.category) !== tab) return false;
      if (filters.favorites && !i.favorite) return false;
      if (!matches(filters.season, i.seasons) || !matches(filters.occasion, i.occasions)) return false;
      if (!matches(filters.color, [i.color, ...i.colors]) || !matches(filters.brand, [i.brand])) return false;
      if (!matches(filters.status, [i.status]) || !matches(filters.size, [i.size]) || !matches(filters.tag, i.tags)) return false;
      if (q) {
        const haystack = [i.brand, i.name, i.color, i.size, i.category, i.subcategory, i.buy_source, i.storage_location, i.notes, ...i.tags].join(" ").toLowerCase();
        if (!q.split(/\s+/).every((word) => haystack.includes(word))) return false;
      }
      return true;
    });
    const sorters: Record<SortKey, (a: ClosetItem, b: ClosetItem) => number> = {
      newest: (a, b) => b.created_at.localeCompare(a.created_at),
      oldest: (a, b) => a.created_at.localeCompare(b.created_at),
      price_high: (a, b) => b.buy_price_chf - a.buy_price_chf,
      price_low: (a, b) => a.buy_price_chf - b.buy_price_chf,
      most_worn: (a, b) => b.wears.length - a.wears.length,
      brand: (a, b) => a.brand.localeCompare(b.brand),
    };
    return [...filtered].sort(sorters[sort]);
  }, [items, query, tab, filters, sort]);

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }
  function stopSelecting() {
    setSelecting(false);
    setSelected(new Set());
    setConfirmingDelete(false);
  }
  function toggleFilter(key: Exclude<keyof Filters, "favorites">, value: string) {
    setFilters((f) => ({ ...f, [key]: f[key].includes(value) ? f[key].filter((v) => v !== value) : [...f[key], value] }));
  }

  function applyStatus(next: "personal" | "in_stock" | "listed") {
    start(async () => {
      const res = await bulkSetStatus([...selected], next);
      if (!res.ok) return setMessage(res.error);
      const { changed, skipped } = res.data;
      setMessage(null);
      toast(`${changed} moved to ${STATUS_LABEL[next]}${skipped ? `. ${skipped} sold left unchanged.` : "."}`, undoStatus(items.filter((i) => selected.has(i.id))));
      stopSelecting();
    });
  }
  function applyDelete() {
    start(async () => {
      const res = await deleteItems([...selected]);
      if (!res.ok) return setMessage(res.error);
      setMessage(null);
      toast(`${res.data.count} deleted.`);
      stopSelecting();
    });
  }

  const today = localDate();

  return (
    <div className="flex flex-col gap-4 md:gap-5">
      <div className="flex flex-wrap items-end justify-between gap-x-3">
        <h1 className="page-title">Closet</h1>
        <div className="flex items-center gap-1">
          <button type="button" aria-label="Select items" aria-pressed={selecting} className={iconButton} data-active={selecting} onClick={() => (selecting ? stopSelecting() : setSelecting(true))}>
            <CheckSquare className="size-5" strokeWidth={1.5} />
          </button>
          <div className="relative flex gap-1">
            <Glide active={view} variant="pill" />
            <button type="button" aria-label="Grid view" aria-pressed={view === "grid"} className={iconButton} data-active={view === "grid"} data-glide={view === "grid" ? "on" : "off"} onClick={() => changeView("grid")}>
              <LayoutGrid className="size-5" strokeWidth={1.5} />
            </button>
            <button type="button" aria-label="Table view" aria-pressed={view === "table"} className={iconButton} data-active={view === "table"} data-glide={view === "table" ? "on" : "off"} onClick={() => changeView("table")}>
              <Table2 className="size-5" strokeWidth={1.5} />
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
        <div className="relative flex items-center">
          <ExpandingSearch label="Search closet" value={query} onChange={setQuery} />
          {unwornCount > 0 && (
            <Link href="/insights" className="beside-search text-sm leading-tight text-muted-foreground underline underline-offset-4 hover:text-foreground">
              <span><span className="num">{unwornCount}</span> not worn in 6+ months. Sell?</span>
            </Link>
          )}
        </div>
        <Button type="button" variant="outline" aria-label={`Filters${activeFilters ? `, ${activeFilters} active` : ""}`} onClick={() => setFilterOpen(true)}>
          <SlidersHorizontal /> {activeFilters > 0 ? <span className="num">{activeFilters}</span> : "Filter"}
        </Button>
      </div>

      <nav aria-label="Categories" className="no-scrollbar relative -mx-4 flex gap-5 overflow-x-auto border-b px-4 md:mx-0 md:px-0">
        {CLOSET_TABS.map((t) => (
          <button key={t} type="button" aria-pressed={tab === t} data-glide={tab === t ? "on" : "off"} onClick={() => setTab(t)} className={cn("-mb-px min-h-11 min-w-11 shrink-0 border-b border-transparent text-muted-foreground whitespace-nowrap", tab === t && "border-foreground text-foreground")}>
            {t}
          </button>
        ))}
        <Glide active={tab} variant="line" />
      </nav>

      {message && (
        <p role="alert" className="warning flex items-center justify-between text-sm">
          {message}
          <button type="button" aria-label="Dismiss" onClick={() => setMessage(null)}><X className="size-4" /></button>
        </p>
      )}

      {visible.length === 0 ? (
        items.length === 0 ? (
          <CaseNotice title="Nothing behind the glass.">
            <Button asChild className="cta"><Link href="/items/new">Add your first item</Link></Button>
          </CaseNotice>
        ) : (
          <CaseNotice title="Not in this case.">
            <p>No items match.</p>
            <Button variant="outline" onClick={() => { setFilters(NO_FILTERS); setQuery(""); setTab("All"); }}>Clear filters</Button>
          </CaseNotice>
        )
      ) : view === "grid" ? (
        <ul className="relics mt-1 md:mt-4">
          {visible.map((item) => {
            const image = primaryImage(item.item_images);
            const listing = openListing(item);
            const isSelected = selected.has(item.id);
            const cpw = costPerWear(item.buy_price_chf, item.wears.length);
            const body = (
              <>
                <div className={cn("frosted case aspect-[3/4]", item.status === "sold" && "ghost")}>
                  {image ? (
                    <Photo src={image} alt={`${item.brand} ${item.name}`} loading="lazy" draggable={false} className={cn("size-full", imageFitClass(item.item_images))} />
                  ) : (
                    <span className="eyebrow grid size-full place-items-center">No photo</span>
                  )}
                  <span className="on-glass absolute top-2 left-2 flex max-w-[calc(100%-3.5rem)] flex-wrap gap-1">
                    <span className="badge">{statusLabel(item)}</span>
                    {isSampleItem(item) && <span className="badge border border-current">Sample</span>}
                  </span>
                  {item.wears.length > 0 && (
                    <span className="badge num on-glass absolute bottom-2 left-2">
                      {item.wears.length}× · {money(cpw)}/wear
                    </span>
                  )}
                  {selecting && (
                    <span aria-hidden className={cn("on-glass absolute top-2 right-2 grid size-7 place-items-center rounded-lg border-2 border-[#0d1214] bg-[#eef3f3] text-[#0d1214]", isSelected && "bg-[#0d1214] text-[#eef3f3]")}>
                      {isSelected && "✓"}
                    </span>
                  )}
                </div>
                <div className="mt-3 flex flex-col gap-1 text-left">
                  <span className="brand truncate">{item.brand}</span>
                  <span className="truncate text-sm text-muted-foreground">{item.name}</span>
                  <span className="num text-sm">
                    {item.sales ? (
                      <Delta value={Number(item.sales.net_profit)} />
                    ) : listing?.list_price != null ? (
                      <>{money(Number(listing.list_price))} <span className="text-muted-foreground">/ {money(item.buy_price_chf)}</span></>
                    ) : (
                      money(item.buy_price_chf)
                    )}
                  </span>
                </div>
              </>
            );
            return (
              <li key={item.id} className="relative flex min-w-0 flex-col select-none [-webkit-touch-callout:none]">
                {selecting ? (
                  <button type="button" aria-pressed={isSelected} className="min-w-0" onClick={() => toggle(item.id)}>{body}</button>
                ) : (
                  <Link
                    href={`/items/${item.id}`}
                    className="min-w-0"
                    draggable={false}
                    onPointerDown={() => startPress(item)}
                    onPointerUp={cancelPress}
                    onPointerLeave={cancelPress}
                    onPointerCancel={cancelPress}
                    onContextMenu={(e) => e.preventDefault()}
                    onClick={(e) => {
                      if (longPressed.current) e.preventDefault();
                    }}
                  >
                    {body}
                  </Link>
                )}
                {!selecting && (
                  <div className="on-glass absolute top-1 right-1 flex flex-col">
                    <FavoriteButton item={item} onError={setMessage} />
                    <ItemMenu
                      item={item}
                      today={today}
                      outfits={outfits}
                      open={menuId === item.id}
                      onOpenChange={(open) => setMenuId(open ? item.id : null)}
                      onSell={() => setSelling(soldTarget(item))}
                      onError={setMessage}
                    >
                      <button type="button" aria-label={`More actions for ${item.name}`} className="fog-spot grid size-11 place-items-center">
                        <MoreHorizontal className="size-[18px]" strokeWidth={1.5} />
                      </button>
                    </ItemMenu>
                  </div>
                )}
                {/* A listed item stays two taps from sold: this button, then Confirm. */}
                {!selecting && item.status === "listed" && (
                  <Button type="button" variant="outline" size="sm" className="mt-2 w-full" onClick={() => setSelling(soldTarget(item))}>Sold</Button>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="-mx-4 overflow-x-auto md:mx-0">
          <table className="w-full min-w-[760px] text-sm">
            <thead>
              <tr className="eyebrow border-b text-left">
                {selecting && <th className="w-10 p-2"><span className="sr-only">Select</span></th>}
                <th className="p-2 pl-4 font-normal md:pl-2">Item</th>
                <th className="p-2 font-normal">Status</th>
                <th className="p-2 text-right font-normal">Cost</th>
                <th className="p-2 text-right font-normal">List</th>
                <th className="p-2 text-right font-normal">Net</th>
                <th className="p-2 text-right font-normal">Wears</th>
                <th className="p-2 text-right font-normal">Days</th>
                <th className="p-2"><span className="sr-only">Action</span></th>
              </tr>
            </thead>
            <tbody>
              {visible.map((item) => {
                const listing = openListing(item);
                const image = primaryImage(item.item_images);
                return (
                  <tr key={item.id} className="border-b">
                    {selecting && (
                      <td className="p-2">
                        <input type="checkbox" className="size-6 accent-foreground" aria-label={`Select ${item.name}`} checked={selected.has(item.id)} onChange={() => toggle(item.id)} />
                      </td>
                    )}
                    <td className="p-2 pl-4 md:pl-2">
                      <Link href={`/items/${item.id}`} className="flex items-center gap-3">
                        <span className="block h-14 w-[42px] shrink-0 case">
                          {image && <Photo src={image} alt="" loading="lazy" className={cn("size-full", imageFitClass(item.item_images))} />}
                        </span>
                        <span className="min-w-0">
                          <span className="block"><span className="brand">{item.brand}</span>{isSampleItem(item) && <span className="text-xs text-muted-foreground"> Sample</span>}</span>
                          <span className="block max-w-56 truncate text-muted-foreground">{item.name}</span>
                        </span>
                      </Link>
                    </td>
                    <td className="p-2 whitespace-nowrap">{statusLabel(item)}</td>
                    <td className="num p-2 text-right">{money(item.buy_price_chf)}</td>
                    <td className="num p-2 text-right">{listing?.list_price != null ? money(Number(listing.list_price)) : "—"}</td>
                    <td className="num p-2 text-right">{item.sales ? <Delta value={Number(item.sales.net_profit)} /> : "—"}</td>
                    <td className="num p-2 text-right">{item.wears.length}</td>
                    <td className="num p-2 text-right">{listing ? daysBetween(listing.listed_at, today) : "—"}</td>
                    <td className="p-2 text-right">
                      {item.status !== "sold" && <Button type="button" variant="outline" size="sm" onClick={() => setSelling(soldTarget(item))}>Sold</Button>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {selecting && (
        <div className="above-tabs glass fixed inset-x-0 z-40 border-t p-3 md:bottom-0 md:left-56">
          <div className="mx-auto flex max-w-6xl flex-col gap-2">
            <div className="flex items-center justify-between text-sm">
              <span className="num" aria-live="polite"><Odometer value={selected.size} /> selected</span>
              <button type="button" className="py-1 underline underline-offset-4" onClick={() => setSelected(new Set(visible.map((i) => i.id)))}>Select all {visible.length}</button>
            </div>
            {confirmingDelete ? (
              <div className="grid grid-cols-2 gap-2">
                <HoldButton size="sm" disabled={pending} onConfirm={applyDelete}>Hold to delete {selected.size}</HoldButton>
                <Button type="button" size="sm" variant="outline" onClick={() => setConfirmingDelete(false)}>Cancel</Button>
              </div>
            ) : (
              <div className="grid grid-cols-4 gap-2">
                <Button type="button" size="sm" variant="outline" disabled={pending || selected.size === 0} onClick={() => applyStatus("in_stock")}>Stock</Button>
                <Button type="button" size="sm" variant="outline" disabled={pending || selected.size === 0} onClick={() => applyStatus("listed")}>Listed</Button>
                <Button type="button" size="sm" variant="outline" disabled={pending || selected.size === 0} onClick={() => applyStatus("personal")}>Personal</Button>
                <Button type="button" size="sm" variant="outline" disabled={pending || selected.size === 0} onClick={() => setConfirmingDelete(true)}>Delete</Button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Filter sheet */}
      <Dialog open={filterOpen} onOpenChange={setFilterOpen}>
        <DialogContent className="sheet">
          <DialogHeader className="text-left">
            <DialogTitle>Filter</DialogTitle>
            <DialogDescription className="num">{visible.length} of {items.length} items</DialogDescription>
          </DialogHeader>
          <div className="flex max-h-[65dvh] flex-col gap-5 -m-1 overflow-y-auto p-1">
            <button type="button" className="chip shrink-0 self-start" data-active={filters.favorites} aria-pressed={filters.favorites} onClick={() => setFilters((f) => ({ ...f, favorites: !f.favorites }))}>
              <HeartIcon className="mr-1.5 size-3.5" /> Favorites
            </button>
            {([["status", "Status"], ["season", "Season"], ["occasion", "Occasion"], ["color", "Color"], ["brand", "Brand"], ["size", "Size"], ["tag", "Tags"]] as const).map(([key, label]) =>
              options[key].length === 0 ? null : (
                <fieldset key={key}>
                  <legend className="eyebrow mb-2">{label}</legend>
                  <div className="flex flex-wrap gap-1.5">
                    {options[key].map((value) => (
                      <button key={value} type="button" className="chip" data-active={filters[key].includes(value)} aria-pressed={filters[key].includes(value)} onClick={() => toggleFilter(key, value)}>
                        {key === "status" ? STATUS_LABEL[value as ItemStatus] : value}
                      </button>
                    ))}
                  </div>
                </fieldset>
              ),
            )}
            <div>
              <label htmlFor="closet-sort" className="eyebrow mb-2 block">Sort</label>
              <select id="closet-sort" className="field" value={sort} onChange={(e) => setSort(e.target.value as SortKey)}>
                <option value="newest">Newest</option>
                <option value="oldest">Oldest</option>
                <option value="most_worn">Most worn</option>
                <option value="price_high">Cost: high to low</option>
                <option value="price_low">Cost: low to high</option>
                <option value="brand">Brand A–Z</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Button type="button" variant="outline" onClick={() => setFilters(NO_FILTERS)}>Clear</Button>
            <Button type="button" onClick={() => setFilterOpen(false)}>Show {visible.length}</Button>
          </div>
        </DialogContent>
      </Dialog>

      <SoldDialog target={selling} platforms={platforms} onClose={() => setSelling(null)} />
    </div>
  );
}
