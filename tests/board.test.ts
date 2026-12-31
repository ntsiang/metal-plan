import assert from "node:assert/strict";
import test from "node:test";
import {
  issue,
  exchanges,
  exchange,
  validate,
  csv,
} from "../src/domain/board.ts";
import { samples } from "../src/data/samples.ts";
import { move, workday } from "../src/domain/calendar.ts";
const job = samples[3],
  other = samples[4];
test("weekend navigation and leap days", () => {
  assert.equal(move("2027-03-05", 1), "2027-03-08");
  assert.equal(move("2027-03-08", -1), "2027-03-05");
  assert.ok(workday("2028-02-29"));
  assert.ok(!workday("2027-02-29"));
});
test("one possible swap clears both jobs without mutating inputs", () => {
  assert.deepEqual(exchanges(job, samples), [other]);
  const next = exchange(job, other, samples);
  assert.equal(next.filter(issue).length, 0);
  assert.equal(samples.filter(issue).length, 1);
});
test("cannot exchange with a different machine, missed deadline or hold", () => {
  for (const v of [
    { ...other, machine: "CNC 04" },
    { ...other, state: "Hold" as const },
    { ...other, slot: "2027-03-09" },
  ])
    assert.throws(() => exchange(job, v, [job, v]));
  assert.equal(exchanges({ ...job, due: job.slot }, samples).length, 0);
});
test("deadline equality and inspection buffer", () => {
  assert.equal(issue({ ...job, qa: 0, due: job.slot }), "");
  assert.equal(issue({ ...job, qa: 1 }), "Material late");
});
test("prevent double booking and duplicate IDs", () => {
  assert.ok(validate({ ...job, id: "N1" }, samples));
  assert.ok(validate({ ...job, id: "j41", slot: "2027-04-01" }, samples));
  assert.equal(validate({ ...job, id: "N1", slot: "2027-04-01" }, samples), "");
});
test("reject invalid ETA, fractional buffer and weekend slot", () => {
  for (const patch of [
    { eta: "" },
    { qa: 0.5 },
    { qa: -1 },
    { slot: "2027-03-06" },
  ])
    assert.ok(validate({ ...job, ...patch }, []));
});
test("exports quoted cells and neutralizes formulas", () => {
  assert.ok(csv([{ ...job, name: '=A1,"x"' }]).includes(`"'=A1,""x"""`));
});
test("reject a stale swap preview after the original job changes", () => {
  assert.throws(
    () =>
      exchange(
        job,
        other,
        samples.map((w) => (w === job ? { ...job, due: w.slot } : w)),
      ),
    /no longer feasible/,
  );
});
test("malformed saved plate data fails validation", () => {
  const plate = {
    alloy: "6061",
    temper: "T651",
    qty: 1,
    t: 1,
    w: 12,
    h: 18,
    origin: "US",
    spec: "ASTM B209",
    compliance: "Domestic",
    mtr: true,
  };
  assert.equal(validate({ ...job, plate }, []), "");
  assert.ok(validate({ ...job, plate: { ...plate, qty: -1 } }, []));
  assert.ok(
    validate({ ...job, plate: { ...plate, spec: "x".repeat(41) } }, []),
  );
});
test("weekday offsets count from the first working day after a weekend", () => {
  assert.equal(move("2027-03-06", 5), "2027-03-12");
  assert.equal(move("2027-03-07", -5), "2027-03-01");
  assert.throws(() => move("2027-03-05", 0.5));
  assert.throws(() => move("invalid", 1));
});
