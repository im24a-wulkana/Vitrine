import { test } from "node:test";
import assert from "node:assert/strict";
import { inkFrames } from "../src/lib/ink";
import { mergeRows } from "../src/lib/rows";

const rows = ["a", "b", "c"].map((id) => ({ id }));
const ids = (list: { id: string }[]) => list.map((r) => r.id).join("");

test("a row being deleted keeps its place, even once the server has dropped it", () => {
  const leaving = [{ item: rows[1], index: 1 }];
  assert.equal(ids(mergeRows(rows, leaving, new Set())), "abc");
  assert.equal(ids(mergeRows([rows[0], rows[2]], leaving, new Set())), "abc");
  assert.equal(ids(mergeRows([], leaving, new Set())), "b");
});

test("a deleted row stays out until the server catches up, and a failed one comes back", () => {
  assert.equal(ids(mergeRows(rows, [], new Set(["b"]))), "ac");
  assert.equal(ids(mergeRows(rows, [], new Set())), "abc");
});

test("ink frames can blend into each other and end up covering the screen", () => {
  const frames = inkFrames(30, 780, 390, 844);
  const shape = (f: string) => f.replace(/-?[\d.]+/g, "#");
  assert.ok(frames.every((f) => shape(f) === shape(frames[0])), "every frame has the same commands");
  // The blot is the first closed shape; its closest point must be past the furthest corner.
  const points = [...frames.at(-1)!.split("Z")[0].matchAll(/(-?[\d.]+) (-?[\d.]+)(?=C|$)/g)].map((m) => Math.hypot(Number(m[1]) - 30, Number(m[2]) - 780));
  assert.ok(points.length > 10);
  assert.ok(Math.min(...points) > Math.hypot(360, 780), `closest edge ${Math.min(...points)}`);
});
