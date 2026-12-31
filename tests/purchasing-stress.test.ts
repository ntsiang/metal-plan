import test from "node:test";
import assert from "node:assert/strict";
import { requests } from "../src/data/samples.ts";
import { offers, order } from "../src/domain/purchasing.ts";
import { issue, validate } from "../src/domain/board.ts";
import { move } from "../src/domain/calendar.ts";
import { drops } from "../src/data/drops.ts";
import type { Work } from "../src/domain/models.ts";

test("10,000 seeded requests share inventory without overbooking or late purchases", (t) => {
  let state = 42;
  function draw(n: number) {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return Math.floor((state / 4294967296) * n);
  }
  let purchased = 0;
  let stockOrders = 0;
  for (let batch = 0; batch < 100; batch++) {
    const rows: Work[] = [];
    const remaining = new Map(drops.map((d) => [d.id, d.qty]));
    for (let i = 0; i < 100; i++) {
      const template = requests[draw(3)];
      const slot = move("2027-03-04", draw(10));
      const job = {
        ...template,
        id: "J" + i,
        machine: "CNC " + i,
        qa: draw(4),
        slot,
        due: move(slot, draw(3)),
        quoted: !!draw(2),
        plate: { ...template.plate!, qty: draw(5) + 1 },
      };
      rows.push(job);
      const options = offers(job, rows);
      for (const [index, o] of options.entries()) {
        assert.ok(o.total > 0 && Number.isSafeInteger(o.total));
        assert.equal(o.total, o.unit * job.plate.qty + o.freight);
        if (index) assert.ok(options[index - 1].total <= o.total);
        assert.ok(move(o.eta, job.qa) <= job.slot);
        if (o.source !== "Cut to size")
          assert.ok(remaining.get(o.source)! >= job.plate.qty);
      }
      if (!options.length) continue;
      const picked = options[draw(options.length)];
      const confirmed = order(rows, job.id, picked.source);
      assert.equal(validate(confirmed, rows.slice(0, -1)), "");
      assert.equal(issue(confirmed), "");
      assert.equal(confirmed.total, picked.total);
      rows[i] = confirmed;
      purchased++;
      if (picked.source !== "Cut to size") {
        stockOrders++;
        remaining.set(
          picked.source,
          remaining.get(picked.source)! - job.plate.qty,
        );
      }
      assert.deepEqual(offers(confirmed, rows), []);
    }
  }
  assert.ok(stockOrders > 100 && purchased > 1000);
  t.diagnostic(
    purchased + " purchases including " + stockOrders + " drop orders",
  );
});
