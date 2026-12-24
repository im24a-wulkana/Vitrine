/** The rows to show while some are being deleted: those folding shut stay in place, deleted ones stay out. */
export function mergeRows<T extends { id: string }>(items: T[], leaving: { item: T; index: number }[], gone: ReadonlySet<string>): T[] {
  const rows = items.filter((item) => !gone.has(item.id));
  // The server may already have dropped a row that is still folding.
  for (const { item, index } of [...leaving].sort((a, b) => a.index - b.index)) {
    if (!rows.some((row) => row.id === item.id)) rows.splice(Math.min(index, rows.length), 0, item);
  }
  return rows;
}
