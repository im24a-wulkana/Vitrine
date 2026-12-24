// The shape of the theme change: an ink blot with a wobbly edge, and a few droplets
// that land just ahead of it. Every frame has the same number of points, which is what
// lets the browser blend one into the next.
const EDGE_POINTS = 14;
const FRAMES = 18;
// Angles are off the line to the middle of the screen, so they land on it from any corner.
const DROPS = [
  { angle: -0.75, at: 0.3, size: 16 },
  { angle: 0.55, at: 0.42, size: 24 },
  { angle: -0.2, at: 0.5, size: 14 },
  { angle: 0.15, at: 0.62, size: 28 },
  { angle: -0.5, at: 0.68, size: 18 },
];

const n = (value: number) => value.toFixed(1);

/** A closed, smooth curve through points around a centre (Catmull-Rom as Béziers). */
function smooth(points: [number, number][]): string {
  const at = (i: number) => points[(i + points.length) % points.length];
  let path = `M${n(points[0][0])} ${n(points[0][1])}`;
  for (let i = 0; i < points.length; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    path += `C${n(b[0] + (c[0] - a[0]) / 6)} ${n(b[1] + (c[1] - a[1]) / 6)} ${n(c[0] - (d[0] - b[0]) / 6)} ${n(c[1] - (d[1] - b[1]) / 6)} ${n(c[0])} ${n(c[1])}`;
  }
  return `${path}Z`;
}

const ring = (x: number, y: number, count: number, radius: (angle: number) => number) =>
  smooth(Array.from({ length: count }, (_, i) => {
    const angle = (i / count) * Math.PI * 2;
    return [x + Math.cos(angle) * radius(angle), y + Math.sin(angle) * radius(angle)];
  }));

/** clip-path values from nothing to covering a width by height screen, starting at x, y. */
export function inkFrames(x: number, y: number, width: number, height: number): string[] {
  const reach = Math.hypot(Math.max(x, width - x), Math.max(y, height - y));
  const inward = Math.atan2(height / 2 - y, width / 2 - x);
  return Array.from({ length: FRAMES + 1 }, (_, frame) => {
    const t = frame / FRAMES;
    const eased = t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;
    // Overshoots the corners, so the wobble never leaves a gap at the end.
    const radius = eased * reach * 1.2;
    const blot = ring(x, y, EDGE_POINTS, (a) => radius * (1 + 0.07 * Math.sin(3 * a + t * 2) + 0.045 * Math.sin(5 * a + 1 - t * 3)));
    const drops = DROPS.map(({ angle, at, size }) => {
      const distance = at * reach;
      const lead = 0.18 * reach;
      const grown = Math.min(1, Math.max(0, (radius - distance + lead) / lead));
      return ring(x + Math.cos(inward + angle) * distance, y + Math.sin(inward + angle) * distance, 6, () => size * Math.sin((grown * Math.PI) / 2));
    });
    return `path("${blot}${drops.join("")}")`;
  });
}
