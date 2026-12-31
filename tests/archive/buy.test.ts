import assert from "node:assert/strict";
import test from "node:test";
import { jobs } from "../../src/data/samples.ts";
import { transit } from "../../src/domain/calendar.ts";
import { offers, assess, evaluate } from "../../src/archive/buy.ts";
const now = "2027-03-01T09:00:00Z";
test("cheapest fails evidence check, ground fails deadline", () => {
  const { pick, options } = evaluate(jobs, false, 0, now, true);
  assert.deepEqual(
    options.map((r) => r.cost),
    [455, 528, 432],
  );
  assert.equal(pick.name, "Express");
  assert.deepEqual(options[0].blocks, ["J41 · late"]);
  assert.deepEqual(options[2].blocks, ["J41 · mill report pending"]);
});
test("two freight charges and two estimates", () => {
  const { pick } = evaluate(jobs, true, 0, now, true);
  assert.equal(pick.cost, 432);
  assert.deepEqual(pick.arrivals, ["2027-03-03", "2027-03-05"]);
  assert.equal(evaluate(jobs, true, 0, now, false).pick.name, "Express");
});
test("exact deadline, impossible deadline and missing date", () => {
  const change = (by: string) =>
    evaluate([{ ...jobs[0], by }, jobs[1]], false, 0, now, true).pick;
  assert.equal(change("2027-03-05").name, "Ground");
  for (const by of ["2027-03-02", "", "2027-03-32"])
    assert.equal(change(by), undefined);
});
test("expiration boundary and refresh", () => {
  const at = "2027-03-01T10:00:00Z";
  assert.equal(evaluate(jobs, true, 0, at, true).pick, undefined);
  assert.equal(evaluate(jobs, false, 1, at, true).pick.cost, 540);
});
test("mismatched grade, temper, size or quantity blocks a verified drop", () => {
  for (const key of ["t", "w", "h", "qty", "alloy", "temper"]) {
    const r = offers(true, 0)[2];
    Object.assign(r.legs[0].lines[0], { [key]: 0 });
    assert.ok(
      assess(r, jobs, now).blocks.includes("J41 · specification mismatch"),
    );
  }
});
test("duplicate and missing lines", () => {
  const r = offers(true, 0)[2];
  r.legs[1] = r.legs[0];
  assert.equal(assess(r, jobs, now).blocks.length, 2);
});
test("weekend, delay and negative days", () => {
  assert.equal(transit("2027-03-05", 1), "2027-03-08");
  assert.throws(() => transit("2027-03-05", -1));
  assert.deepEqual(assess(offers(true, 0)[2], jobs, now, 2).blocks, [
    "J41 · late",
    "J42 · late",
  ]);
});
