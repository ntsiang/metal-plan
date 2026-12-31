import assert from "node:assert/strict";
import test from "node:test";
import { readOrders } from "../src/data/workspace.ts";
import { samples } from "../src/data/samples.ts";
const spacer = samples.find((w) => w.id === "J12")!;
const legacy = { ...spacer, id: "B12", due: "2027-03-12" };
test("an intentionally empty schedule stays empty", () => {
  assert.deepEqual(readOrders("[]"), []);
  assert.deepEqual(readOrders(null), samples);
});
test("invalid stored rows and duplicate shifts cannot load", () => {
  for (const raw of [
    "bad",
    "null",
    "[null]",
    JSON.stringify([spacer, { ...spacer, id: "X" }]),
  ])
    assert.throws(() => readOrders(raw));
});
test("migrating the spacer job preserves edits", () => {
  assert.deepEqual(readOrders(JSON.stringify([legacy])), [
    { ...legacy, id: "J12" },
  ]);
});
test("a custom job ID takes precedence over sample migration", () => {
  const rows = [legacy, { ...spacer, id: "j12", slot: "2027-03-09" }];
  assert.deepEqual(readOrders(JSON.stringify(rows)), rows);
});
