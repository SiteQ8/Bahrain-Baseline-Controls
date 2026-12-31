// The sieve: one hole for each control, set in five rings and shared out among the seven domains. A control that is met
// holds a pearl. Pearl merchants of the Arabian Gulf graded pearls with round sieves like this one.
export const BOX = '0 0 520 520';
export const C = 260;
export const HOLE = 11.5;
const RINGS = [198, 162, 126, 90, 54];
const STEP = 33;
const EDGE = 236;
const n = (v) => Math.round(v * 10) / 10;

// How many holes of a domain each ring takes. The outer rings are longer, so they take more.
function share(count, span) {
  const room = RINGS.map((r) => (span * r) / STEP);
  const sum = room.reduce((a, b) => a + b, 0);
  const want = room.map((x) => (x / sum) * count);
  const got = want.map(Math.floor);
  let left = count - got.reduce((a, b) => a + b, 0);
  want.map((x, i) => [x - got[i], i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).forEach(([, i]) => { if (left > 0) { got[i] += 1; left -= 1; } });
  return got;
}

// groups: [{ id, units: [ids] }]. flip runs the domains the other way round, for a page read from the right.
export function sieve(groups, flip) {
  const total = groups.reduce((s, g) => s + g.units.length, 0);
  const side = flip ? -1 : 1; let from = 0;
  const at = (t, r) => [n(C + side * r * Math.sin(t)), n(C - r * Math.cos(t))];
  const holes = []; const rims = [];
  for (const g of groups) {
    const span = (g.units.length / total) * Math.PI * 2; const pts = [];
    share(g.units.length, span).forEach((m, k) => { for (let i = 0; i < m; i++) pts.push([from + (span * (i + 0.5)) / m, RINGS[k]]); });
    pts.sort((a, b) => a[0] - b[0] || b[1] - a[1]);
    g.units.forEach((id, i) => { const [x, y] = at(...pts[i]); holes.push({ id, x, y }); });
    const gap = 0.022; const [x0, y0] = at(from + gap, EDGE); const [x1, y1] = at(from + span - gap, EDGE); const [lx, ly] = at(from + span / 2, EDGE + 15);
    rims.push({ id: g.id, d: `M${x0} ${y0}A${EDGE} ${EDGE} 0 ${span > Math.PI ? 1 : 0} ${flip ? 0 : 1} ${x1} ${y1}`, x: lx, y: ly });
    from += span;
  }
  return { holes, rims };
}
export const half = ({ x, y }, r = HOLE) => `M${n(x - r)} ${y}A${r} ${r} 0 0 0 ${n(x + r)} ${y}Z`;
