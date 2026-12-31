import test from "node:test";
import assert from "node:assert/strict";
import { plan, area } from "../../src/archive/planner.ts";
import { stock, demo } from "../../src/archive/demo.ts";
const sheet = { ...stock[0], w: 100, h: 50 };
const part = { ...demo[0], w: 49, h: 50, qty: 2 };
const run = (changes = {}, gap = 2, rotate = false) =>
  plan([sheet], [{ ...part, ...changes }], gap, rotate, true);
test("both fill the batch, with different sheet charges", () => {
  const a = plan(stock, demo, 3, true, true),
    b = plan(stock, demo, 3, true, false);
  assert.deepEqual(
    [a.count, b.count, a.cost, b.cost, a.waste, b.waste],
    [6, 6, 172, 284, 139600, 1179600],
  );
});
test("exact gap fits, one extra mm fails", () => {
  assert.equal(run().loss, 100);
  assert.equal(run().count, 2);
  assert.deepEqual(run({}, 3).missing, [0]);
  assert.equal(run({ w: 50 }, 0).count, 2);
});
test("rotation required and no outer margin", () => {
  const r = { w: 50, h: 100, qty: 1 };
  assert.equal(run(r).util, 0);
  assert.equal(run(r, 5, true).util, 100);
});
for (const change of [
  { alloy: "5052" },
  { temper: "T4" },
  { thickness: 4 },
  { w: 101 },
])
  test("reject incompatible " + JSON.stringify(change), () =>
    assert.equal(run(change).cost, 0),
  );
test("malformed inputs", () => {
  for (const patch of [
    { qty: 0 },
    { qty: 101 },
    { qty: 1.2 },
    { w: NaN },
    { h: Infinity },
    { w: -1 },
    { temper: "" },
  ])
    assert.throws(() => run(patch));
  for (const g of [-1, 51, NaN, 0.1]) assert.throws(() => run({}, g));
  assert.throws(() => plan([sheet, sheet], demo, 3, true, true));
});
test("bounds, separation and area across varied batches", () => {
  for (let i = 1; i <= 100; i++) {
    const gap = i % 7;
    const p = run({ w: (i % 23) + 1, h: (i % 17) + 1, qty: 40 }, gap, true);
    for (const s of p.used) {
      const boxes = [...s.parts, ...s.free];
      for (const [j, a] of boxes.entries()) {
        assert.ok(
          a.x >= 0 &&
            a.y >= 0 &&
            a.x + a.w <= s.w &&
            a.y + a.h <= s.h &&
            area(a) > 0,
        );
        for (const b of boxes.slice(j + 1))
          assert.ok(
            a.x + a.w + gap <= b.x ||
              b.x + b.w + gap <= a.x ||
              a.y + a.h + gap <= b.y ||
              b.y + b.h + gap <= a.y,
          );
      }
      assert.ok(p.loss >= 0);
      if (!gap) assert.equal(p.loss, 0);
    }
  }
});
import { compare } from "../../src/archive/planner.ts";
import { scenarios } from "../../src/archive/demo.ts";
test("no rotation avoids greedy extra purchase", () => {
  const { best, first, candidates } = compare(stock, demo, 3, false);
  assert.equal(best.cost, 284);
  assert.equal(first.cost, 284);
  assert.equal(candidates[2].cost, 382);
});
test("first fit can beat largest first on count", () => {
  const orders = [
    { ...part, w: 50, qty: 2 },
    { ...part, w: 100, qty: 1 },
  ];
  const { best, first, candidates } = compare([sheet], orders, 0, false);
  assert.equal(first.count, 2);
  assert.equal(candidates[2].count, 1);
  assert.equal(best.count, 2);
});
test("rush outranks total and clearing priority recovers four", () => {
  const s = scenarios[1];
  assert.equal(compare(s.stock, s.orders, 3, true).best.urgent, 1);
  assert.equal(
    compare(
      s.stock,
      s.orders.map((o) => ({ ...o, urgent: false })),
      3,
      true,
    ).best.count,
    4,
  );
});
test("grain lock prevents rotation even when enabled globally", () => {
  const s = scenarios[2];
  assert.equal(compare(s.stock, s.orders, 3, true).best.count, 0);
  assert.equal(
    compare(s.stock, [{ ...s.orders[0], locked: false }], 3, true).best.count,
    1,
  );
});
test("minimum side is inclusive, scrap and kerf are distinct", () => {
  const o = { ...part, qty: 1, w: 48 };
  const p = compare([sheet], [o], 2, false, 50).best;
  assert.deepEqual([p.reusable, p.loss, p.scrap], [2500, 100, 0]);
  assert.equal(compare([sheet], [o], 2, false, 51).best.scrap, 2500);
});
test("short edge trim consumes only remaining stock", () => {
  const p = run({ w: 99, qty: 1 }, 4);
  assert.equal(p.loss, 50);
  assert.equal(p.leftover, 0);
});
test("empty input, limits, invalid cost, invalid threshold", () => {
  for (const input of [[], Array(51).fill(sheet), [{ ...sheet, cost: -1 }]])
    assert.throws(() => compare(input, [part], 2, true));
  for (const input of [[], Array(21).fill(part), [{ ...part, qty: 100 }, part]])
    assert.throws(() => compare([sheet], input, 2, true));
  for (const min of [NaN, -1, 1.5, 10001])
    assert.throws(() => compare([sheet], [part], 2, true, min));
});
test("stable ties retain rack order and leave inputs unchanged", () => {
  const original = structuredClone(sheet);
  const a = compare([sheet, { ...sheet, id: "B" }], [part], 2, true);
  assert.equal(a.best, a.first);
  assert.equal(a.best.used[0].id, sheet.id);
  assert.deepEqual(sheet, original);
});
test("vertical split can complete what horizontal misses", () => {
  const orders = [
    { ...part, w: 60, h: 30, qty: 1 },
    { ...part, w: 40, h: 50, qty: 1 },
  ];
  const { first, best, candidates } = compare([sheet], orders, 0, false);
  assert.equal(first.count, 1);
  assert.equal(candidates[1].count, 2);
  assert.equal(best.count, 2);
});
