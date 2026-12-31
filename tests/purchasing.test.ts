import test from "node:test";
import assert from "node:assert/strict";
import { requests, samples } from "../src/data/samples.ts";
import { offers, order } from "../src/domain/purchasing.ts";
import { readOrders } from "../src/data/workspace.ts";
const [job, large, waiting] = requests;
test("J48 compares two eligible drops with a cut quote including freight", () => {
  assert.deepEqual(
    offers(job, requests).map((x) => [x.source, x.total]),
    [
      ["D-319", 121],
      ["D-204", 137],
      ["Cut to size", 179],
    ],
  );
});
test("Existing orders have no purchase path", () => {
  for (const w of samples) {
    assert.deepEqual(offers(w, samples), []);
    assert.throws(() => order(samples, w.id, "D-204"));
  }
});
test("A quote covers the full quantity and pending prices cannot be purchased", () => {
  assert.deepEqual(offers(large, requests), []);
  assert.deepEqual(
    offers({ ...large, quoted: true }, requests).map((o) => o.total),
    [184],
  );
  assert.throws(() => order(requests, waiting.id, "Cut to size"));
});
test("Purchase survives reload and prevents repeat purchases and double allocation", () => {
  const w = order(requests, job.id, "D-319");
  const rows = readOrders(JSON.stringify([w]));
  assert.equal(rows[0].state, "Inbound");
  assert.throws(() => order(rows, w.id, "D-204"));
  assert.ok(
    !offers({ ...job, id: "J98" }, rows).some((x) => x.source === "D-319"),
  );
});
test("Late and nonconforming stock are excluded at confirmation", () => {
  assert.throws(() => order(requests, job.id, "D-172"));
  assert.throws(() => order([{ ...job, slot: "2027-03-05" }], job.id, "D-319"));
});

test("Cut quotes respect origin, specification and compliance limits", () => {
  for (const change of [
    { origin: "CA" },
    { compliance: "Other" },
    { spec: "ASTM A240" },
  ]) {
    const request = { ...job, plate: { ...job.plate!, ...change } };
    assert.deepEqual(offers(request, [request]), []);
  }
});

test("Offers exclude invalid deadlines, inspection times and nonpersistable prices", () => {
  for (const request of [
    { ...job, slot: "invalid" },
    { ...job, due: "2027-03-01" },
    { ...job, qa: -1 },
    {
      ...large,
      quoted: true,
      plate: { ...large.plate!, t: 10000, w: 10000, h: 10000, qty: 10000 },
    },
    { ...job, plate: { ...job.plate!, t: 1e-300, w: 1e-300 } },
  ]) {
    assert.deepEqual(offers(request, [request]), []);
  }
});
