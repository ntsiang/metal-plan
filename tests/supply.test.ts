import test from "node:test";
import assert from "node:assert/strict";
import { samples } from "../src/board.ts";
import { stock } from "../src/nox.ts";
import {
  requirement,
  line,
  blockers,
  drops,
  cleared,
  classify,
  type Delivery,
} from "../src/supply.ts";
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
test("delivery identity and entity ordering", () => {
  const d: Delivery = {
    id: "one",
    entity: "PO",
    event: "order.status_changed",
    at: "2027-03-02T10:00Z",
  };
  assert.equal(classify([d], d), "Duplicate");
  const old = { ...d, id: "two", at: "2027-03-01T10:00Z" };
  assert.equal(classify([d], old), "Stale");
  assert.equal(classify([d], { ...old, entity: "another" }), "Accepted");
});
test("stock rejects absent keys", async () => assert.rejects(stock(j, "")));
test("stock uses temporary filters and rejects bad units and shortages", async () => {
  const x = {
    drop_id: "D",
    shape: "Plate",
    alloy: j.alloy,
    temper: j.temper,
    available_quantity: 1,
    unit_price: 34,
    dimensions: { unit: "in", thickness: 1, width: 12, length: 18 },
  };
  const rows = await stock(j, "nox_test_fixture", async (url) => {
    assert.ok(!String(url).includes("J41"));
    return Response.json({
      data: [
        x,
        { ...x, available_quantity: 0 },
        { ...x, dimensions: { ...x.dimensions, unit: "mm" } },
      ],
    });
  });
  assert.equal(rows.length, 1);
  assert.equal(rows[0].price, 34);
});
import { trackingUpdate } from "../src/supply.ts";
test("only the mapped inbound job accepts a current delivery date", () => {
  const detail = {
    customer_po: "PO-410",
    tracking: { estimated_delivery: "2027-03-03" },
  };
  assert.equal(trackingUpdate(w, detail)?.eta, "2027-03-03");
  assert.equal(
    trackingUpdate(w, { ...detail, customer_po: "PO-411" }),
    undefined,
  );
  assert.equal(trackingUpdate({ ...w, state: "Ready" }, detail), undefined);
  for (const date of [null, undefined, "2027-02-29", "invalid"])
    assert.equal(
      trackingUpdate(w, { ...detail, tracking: { estimated_delivery: date } }),
      undefined,
    );
});
