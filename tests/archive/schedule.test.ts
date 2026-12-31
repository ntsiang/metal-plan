import test from "node:test";
import assert from "node:assert/strict";
import { review } from "../../src/archive/schedule.ts";
test("a Thursday arrival is still feasible", () =>
  assert.equal(review(1, true, true).conflict, false));
test("Friday arrival clears Monday and enables a swap", () => {
  const plan = review(2, true, true);
  assert.equal(plan.cleared, "2027-03-08");
  assert.ok(plan.canSwap);
});
test("holds, tight deadlines and later deliveries rule out swapping", () => {
  for (const plan of [
    review(2, false, true),
    review(2, true, false),
    review(3, true, true),
  ])
    assert.ok(plan.conflict && !plan.canSwap);
});
