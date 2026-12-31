import test from "node:test";
import assert from "node:assert/strict";
import { validBlank } from "../src/domain/plate.ts";
import { drops } from "../src/data/drops.ts";
const sample = drops[0];
test("stock identifiers are unique", () =>
  assert.equal(new Set(drops.map((d) => d.id)).size, drops.length));
test("sample lots have valid dimensions, quantity and grade", () =>
  assert.ok(drops.every(validBlank)));
test("unverified origin remains unknown", () =>
  assert.equal(drops.find((d) => d.id === "D-172")?.origin, ""));
test("sample total includes one freight charge", () =>
  assert.equal(sample.price + sample.freight, 137));
for (const invalid of [
  { qty: 0 },
  { qty: 1.5 },
  { qty: 10001 },
  { w: Infinity },
  { t: 0 },
  { h: -1 },
  { temper: "" },
  { alloy: "!" },
])
  test("reject " + JSON.stringify(invalid), () =>
    assert.ok(!validBlank({ ...sample, ...invalid })),
  );
