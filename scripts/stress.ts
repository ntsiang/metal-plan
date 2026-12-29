import assert from "node:assert/strict";
import {
  compare,
  area,
  type Order,
  type Stock,
  type Layout,
} from "../src/archive/planner.ts";
import { grades } from "../src/archive/demo.ts";
let seed = 20261222;
function draw(n: number) {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return Math.floor((seed / 4294967296) * n);
}
function verify(
  p: Layout,
  stock: Stock[],
  orders: Order[],
  gap: number,
  rotate: boolean,
  min: number,
) {
  const remaining = orders.map((o) => o.qty);
  let charge = 0,
    opened = 0,
    output = 0,
    priority = 0,
    saved = 0,
    scrap = 0;
  const ids = new Set();
  for (const s of p.used) {
    const raw = stock.find((x) => x.id === s.id)!;
    assert.ok(raw && s.parts.length && !ids.has(s.id));
    ids.add(s.id);
    opened += area(raw);
    charge += raw.cost;
    let occupied = 0;
    const boxes = [...s.parts, ...s.free];
    for (const [j, a] of boxes.entries()) {
      occupied += area(a);
      assert.ok(
        a.x >= 0 &&
          a.y >= 0 &&
          a.w > 0 &&
          a.h > 0 &&
          a.x + a.w <= raw.w &&
          a.y + a.h <= raw.h,
      );
      for (let k = 0; k < j; k++) {
        const b = boxes[k];
        assert.ok(
          a.x + a.w + gap <= b.x ||
            b.x + b.w + gap <= a.x ||
            a.y + a.h + gap <= b.y ||
            b.y + b.h + gap <= a.y,
        );
      }
    }
    assert.ok(occupied <= area(raw) && (gap !== 0 || occupied === area(raw)));
    for (const r of s.free)
      if (r.w >= min && r.h >= min) saved += area(r);
      else scrap += area(r);
    for (const r of s.parts) {
      const o = orders[r.line];
      assert.ok(
        o.alloy === raw.alloy &&
          o.temper === raw.temper &&
          o.thickness === raw.thickness,
      );
      assert.ok(!r.turned || (rotate && !o.locked));
      assert.equal(r.w, r.turned ? o.h : o.w);
      assert.equal(r.h, r.turned ? o.w : o.h);
      remaining[r.line]--;
      output += area(o);
      if (o.urgent) priority++;
    }
  }
  for (const line of p.missing) remaining[line]--;
  assert.ok(remaining.every((x) => x === 0));
  assert.equal(
    p.count + p.missing.length,
    orders.reduce((sum, o) => sum + o.qty, 0),
  );
  assert.equal(p.total, opened);
  assert.equal(p.output, output);
  assert.equal(p.cost, charge);
  assert.equal(priority, p.urgent);
  assert.equal(p.reusable, saved);
  assert.equal(p.scrap, scrap);
  assert.equal(output + saved + scrap + p.loss, opened);
  assert.ok(p.loss >= 0);
}
let improved = 0,
  priorityWins = 0,
  complete = 0,
  cheaper = 0,
  tradeoffs = 0;
for (let n = 0; n < 5000; n++) {
  const gap = draw(12),
    rotate = !!draw(2),
    min = draw(250);
  const stock = Array.from({ length: 1 + draw(10) }, (_, i) => ({
    ...grades[draw(3)],
    id: "S" + i,
    w: 200 + draw(1400),
    h: 200 + draw(1100),
    cost: 1 + draw(400),
  }));
  const orders = Array.from({ length: 1 + draw(10) }, () => ({
    ...grades[draw(3)],
    w: 1 + draw(800),
    h: 1 + draw(750),
    qty: 1 + draw(6),
    urgent: !draw(5),
    locked: !draw(4),
  }));
  const { best, first, candidates } = compare(stock, orders, gap, rotate, min);
  for (const p of candidates) {
    verify(p, stock, orders, gap, rotate, min);
    assert.ok(
      best.urgent > p.urgent ||
        (best.urgent === p.urgent && best.count >= p.count),
    );
  }
  if (best.urgent > first.urgent) priorityWins++;
  if (best.count > first.count) improved++;
  if (best.count < first.count) tradeoffs++;
  if (!first.missing.length) {
    complete++;
    assert.ok(!best.missing.length && best.cost <= first.cost);
    if (best.cost < first.cost) cheaper++;
  }
}
console.log({
  batches: 5000,
  layouts: 50000,
  improved,
  priorityWins,
  tradeoffs,
  complete,
  cheaper,
});
const stock = Array.from({ length: 50 }, (_, i) => ({
  ...grades[0],
  id: "S" + i,
  w: 2400,
  h: 1200,
  cost: 250 - i,
}));
const orders = Array.from({ length: 20 }, (_, i) => ({
  ...grades[0],
  w: 400 + i * 10,
  h: 300 + i * 11,
  qty: 5,
}));
const times = [];
for (let i = 0; i < 110; i++) {
  const start = performance.now();
  const result = compare(stock, orders, 3, true);
  const elapsed = performance.now() - start;
  if (i >= 10) times.push(elapsed);
  assert.equal(result.best.count, 100);
}
times.sort((a, b) => a - b);
console.log("100 pieces × 50 sheets, 100 runs, ms", {
  median: times[49],
  p95: times[94],
  max: times[99],
});
