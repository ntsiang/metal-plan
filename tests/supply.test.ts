import test from "node:test";
import assert from "node:assert/strict";
import { samples } from "../src/board.ts";

import { requirement, line, blockers, drops, cleared } from "../src/supply.ts";
const w = samples[3],
  s = requirement(w)!,
  j = { ...s, ...line(w)! };
test("dock cutoff rolls across weekend", () =>
  assert.equal(line({ ...w, slot: "2027-03-08" })?.by, "2027-03-05"));
test("changed materials never inherit sample dimensions", () =>
  assert.equal(line({ ...w, material: "steel" }), undefined));
test("invalid quantities cannot be priced", () =>
  assert.equal(line(w, { ...s, qty: 0.1 }), undefined));
test("only one sample candidate meets the deadline and specs", () =>
  assert.deepEqual(
    drops.filter((d) => !blockers(j, d).length).map((d) => d.id),
    ["D-204"],
  ));
for (const [key, value] of Object.entries({
  t: 0.9,
  w: 13,
  h: 11,
  alloy: "7075",
  temper: "T6",
  qty: 0,
  origin: "",
  compliance: "Unknown",
  spec: "",
  mtr: false,
  eta: "2027-03-05",
}))
  test("reject mismatch " + key, () =>
    assert.ok(blockers(j, { ...drops[0], [key]: value }).length),
  );
test("inspection cannot skip required checks", () => {
  assert.ok(!cleared([true, true, true], true));
  assert.ok(cleared([true, true, true], false));
  assert.ok(!cleared([], false));
});
test("moving the booked shift changes the last usable arrival", () => {
  assert.equal(line(w)?.by, "2027-03-04");
  assert.equal(line({ ...w, slot: "2027-03-08" })?.by, "2027-03-05");
});
test("a Friday lot becomes timely after the Monday swap", () => {
  const lot = drops.find((d) => d.id === "D-319")!;
  assert.deepEqual(blockers(j, lot), ["Late arrival"]);
  assert.deepEqual(blockers({ ...j, by: "2027-03-05" }, lot), []);
});
