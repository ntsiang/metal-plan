import test from "node:test";
import assert from "node:assert/strict";
import { samples, requirement } from "../src/data/samples.ts";
import { drops } from "../src/data/drops.ts";
import { assess } from "../src/domain/decisions.ts";
import { issue } from "../src/domain/board.ts";
import { readOrders } from "../src/data/workspace.ts";
const job = samples.find((x) => x.id === "J41")!;
const spec = requirement(job)!;
const [good, docs, late, wrong] = drops;
test("Backup changes readiness without releasing or cancelling the PO", () => {
  const { backup } = assess(job, spec, good, samples);
  assert.ok(backup);
  assert.equal(backup.po, job.po);
  assert.equal(backup.state, "Inbound");
  assert.equal(issue(backup), "");
  assert.deepEqual(readOrders(JSON.stringify([backup])), [
    JSON.parse(JSON.stringify(backup)),
  ]);
  assert.equal(assess(backup, spec, good, samples).backup, undefined);
});
test("Allocated stock cannot cover a second job", () => {
  const { backup } = assess(job, spec, good, samples);
  const other = { ...job, id: "J99" };
  const option = assess(other, spec, good, [backup!, other]);
  assert.equal(option.backup, undefined);
  assert.ok(option.reasons.includes("Quantity"));
});
test("A review flag cannot waive documentation or engineering checks", () => {
  for (const drop of [docs, wrong, { ...late, mtr: false }]) {
    const result = assess({ ...job, review: "Flagged" }, spec, drop, samples);
    assert.ok(!result.backup && !result.swap);
  }
});
test("Late stock permits a swap only when both deadlines hold", () => {
  const result = assess(job, spec, late, samples);
  assert.equal(result.swap?.id, "J12");
  assert.ok(!result.backup);
  assert.ok(!assess({ ...job, due: job.slot }, spec, late, samples).swap);
});
