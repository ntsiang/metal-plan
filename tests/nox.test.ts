import test from "node:test";
import assert from "node:assert/strict";
import { jobs } from "../src/buy.ts";
import { lookup, plateLines, uat } from "../src/nox.ts";
const fake = "nox_" + "test_" + "fixture";
const one = [jobs[0]];
const catalog = { Plate: [{ code: "6061", tempers: ["T651"] }] };
const response = (data: unknown) => Response.json(data);
test("health only without key, no headers or job data", async () => {
  let calls = 0;
  await lookup(one, "", async (url, opts) => {
    calls++;
    assert.equal(url, uat + "/api/health");
    assert.equal(opts?.headers, undefined);
    assert.equal(opts?.body, undefined);
    return response({ status: "ok" });
  });
  assert.equal(calls, 1);
});
test("catalog then plate estimate sends specs only and reads total", async () => {
  const reply = await lookup(one, fake, async (url, opts) => {
    assert.equal(new Headers(opts?.headers).get("x-api-key"), fake);
    if (url === uat + "/api/v1/materials?product_type=Plate")
      return response(catalog);
    assert.equal(url, uat + "/api/v1/prices");
    assert.deepEqual(JSON.parse(String(opts?.body)), {
      lines: [
        {
          ref: "plate-1",
          product_type: "Plate",
          alloy: "6061",
          temper: "T651",
          thickness: 1,
          width: 12,
          length: 18,
          requested_quantity: 1,
        },
      ],
    });
    return response({
      estimate: true,
      currency: "USD",
      lines: [{ ref: "plate-1", priced: true, unit_price: 1, total: 170 }],
    });
  });
  assert.equal(reply.mode, "estimate");
  assert.equal(reply.results[0].total, 170);
});
test("unsupported temper stops before pricing", async () => {
  const r = await lookup(
    [{ ...jobs[0], temper: "T4" }],
    fake,
    async (_, opts) => {
      assert.equal(opts?.method, "GET");
      return response(catalog);
    },
  );
  assert.equal(r.mode, "unsupported");
});
test("unpriced line stays unknown", async () => {
  const r = await lookup(one, fake, async (_, opts) =>
    response(
      opts?.body
        ? {
            estimate: true,
            currency: "USD",
            lines: [
              { ref: "plate-1", priced: false, total: null, reason: "Review" },
            ],
          }
        : catalog,
    ),
  );
  assert.equal(r.mode, "estimate");
  assert.equal(r.results[0].total, null);
});
test("reject wrong key type, invalid dimensions and overlong batches", async () => {
  await assert.rejects(
    lookup(one, "wrong", async () => {
      throw Error("Unexpected request");
    }),
    /Only sandbox/,
  );
  assert.throws(() => plateLines(Array(31).fill(one[0])));
  assert.throws(() => plateLines([{ ...one[0], qty: 0 }]));
});
test("rate limit and malformed estimates fail closed", async () => {
  await assert.rejects(
    lookup(one, fake, async () => new Response(null, { status: 429 })),
    /429/,
  );
  await assert.rejects(
    lookup(one, fake, async () => response(catalog)),
    /Invalid estimate/,
  );
});
test("batch prices follow the reference even if the supplier reorders lines", async () => {
  const result = await lookup([...one, ...one], fake, async (_, opts) =>
    response(
      opts?.body
        ? {
            estimate: true,
            currency: "USD",
            lines: [
              { ref: "plate-2", total: 20, priced: true },
              { ref: "plate-1", total: 10, priced: true },
            ],
          }
        : catalog,
    ),
  );
  assert.equal(result.mode, "estimate");
  assert.deepEqual(
    result.results.map((row) => row.total),
    [10, 20],
  );
});
test("duplicate price references cannot overwrite another job", async () => {
  const row = { ref: "plate-1", total: 10, priced: true };
  await assert.rejects(
    lookup([...one, ...one], fake, async (_, opts) =>
      response(
        opts?.body
          ? { estimate: true, currency: "USD", lines: [row, row] }
          : catalog,
      ),
    ),
    /Invalid line/,
  );
});
