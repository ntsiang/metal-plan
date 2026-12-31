import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [1440, 375]) {
    const p = await browser.newPage({
      viewport: { width, height: 900 },
      isMobile: width < 500,
      hasTouch: width < 500,
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(4000);
    const outside = [];
    const origin = new URL(process.argv[2] || "http://127.0.0.1:5173/").origin;
    await p.route("**/*", (route) => {
      if (new URL(route.request().url()).origin === origin)
        return route.continue();
      outside.push(route.request().url());
      return route.abort();
    });
    await p.goto(process.argv[2] || "http://127.0.0.1:5173/");
    const button = (name) => p.getByRole("button", { name, exact: true });
    const checkWidth = async () =>
      assert.ok(
        await p.evaluate(
          () =>
            document.documentElement.scrollWidth <= innerWidth &&
            innerWidth <= screen.width,
        ),
      );
    await p.getByRole("heading", { name: "Production schedule" }).waitFor();
    assert.match(await p.title(), /Metal Plan/);
    await p.getByText("METAL PLAN", { exact: true }).waitFor();
    await checkWidth();
    await button("Preview swap · J12").click();
    await button("Apply swap").click();
    await p.reload();
    await p.getByText(/0 at risk/).waitFor();
    await button("Reset").click();
    await button("Reset schedule").click();
    await button("Edit").click();
    await p.getByLabel("Finish by").fill("2027-03-05");
    await button("Save order").click();
    await p.getByText("Supervisor review needed").waitFor();
    await button("Undo").click();
    await button("Log existing order").click();
    await p.getByLabel("Job ID").fill("A55");
    await p.getByLabel("Part name").fill("Drive plate");
    await p.getByLabel("Supplier / purchase order").fill("PO-901");
    await p.getByLabel("Material / size").fill("6061");
    await p.getByLabel("Machine", { exact: true }).fill("CNC 01");
    await button("Save order").click();
    await p.getByRole("alert").waitFor();
    await p.getByLabel("Machine", { exact: true }).fill("CNC 04");
    await button("Save order").click();
    await p.getByLabel("Search work orders").fill("A55");
    await p.getByText("1 of 1 matching orders shown").waitFor();
    await checkWidth();
    await button("Edit").click();
    assert.ok(await p.getByLabel("Expected arrival").isDisabled());
    await button("Cancel").click();
    await button("Reset").click();
    await button("Reset schedule").click();
    await button("At risk (1)").click();
    await p.locator(".risklist button").click();
    await checkWidth();
    await button("At risk (1)").click();
    await button("Preview swap · J12").waitFor();
    await button("View purchase order").click();
    await p.getByRole("heading", { name: /PO-410/ }).waitFor();
    const readonly = async () => {
      assert.ok(
        await p.locator(".order-list [aria-current]").evaluate((el) => {
          const row = el.getBoundingClientRect(),
            list = el.parentElement.getBoundingClientRect();
          return row.top >= list.top - 1 && row.bottom <= list.bottom + 1;
        }),
      );
      assert.equal(
        await p
          .locator(
            "main input, main select, main textarea, main section:nth-child(2) button",
          )
          .count(),
        0,
      );
      await checkWidth();
    };
    await readonly();
    await button("Needs ordering").click();
    await p.getByText("NoxDrops · D-319 · $121 total").waitFor();
    await checkWidth();
    await p.getByRole("button", { name: /J49 · Clamp inserts/ }).click();
    await button("Simulate quote request").click();
    await button("Review Cut to size").waitFor();
    await button("Production").click();
    await button("Preview swap · J12").waitFor();
    await button("Materials").click();
    await p.getByRole("button", { name: /J50 · Pump covers/ }).click();
    await p.getByText(/Awaiting pricing. No purchase/).waitFor();
    await p.getByRole("button", { name: /J48 · Fixture riser/ }).click();
    await button("Review D-319").click();
    await button("Cancel").click();
    await button("Review D-319").click();
    await button("Simulate purchase").click();
    await p.getByRole("heading", { name: /SIM-J48/ }).waitFor();
    await readonly();
    await button("Needs ordering").click();
    assert.equal(
      await p.getByRole("button", { name: /J48 · Fixture riser/ }).count(),
      0,
    );
    await button("New material request").click();
    await p.getByLabel("Job ID").fill("N51");
    await p.getByLabel("Part name").fill("Clamp base");
    await button("Save request").click();
    await p.getByRole("button", { name: /N51 · Clamp base/ }).click();
    assert.equal(await button("Review D-319").count(), 0);
    await button("Review D-204").waitFor();
    await p.reload();
    await button("Materials").click();
    await button("Current orders").click();
    await p.getByRole("button", { name: /J48 · Fixture riser/ }).click();
    await p.getByRole("heading", { name: /SIM-J48/ }).waitFor();
    await readonly();
    await button("Production").click();
    await p.getByLabel("Search work orders").fill("J48");
    await p
      .locator("#inspector")
      .getByText(/SIM-J48/)
      .waitFor();
    await button("Reset").click();
    await button("Reset schedule").click();
    await p.getByText("Receiving and inspection").click();
    assert.ok(await button("Release kit").isDisabled());
    for (const name of [
      "Received full",
      "Verified alloy",
      "Checked origin",
      "Matched mill",
    ])
      await p.getByLabel(new RegExp(name)).check();
    await button("Release kit").click();
    await p.getByText("Kit released").waitFor();
    await p.reload();
    await p.getByText(/0 at risk/).waitFor();
    await p.getByLabel("First shift").fill("2099-12-31");
    assert.equal(await p.locator('button[aria-label*="2100-"]').count(), 0);
    assert.deepEqual(outside, []);
    assert.deepEqual(errors, []);
    console.log(width, "passed");
    await p.close();
  }
} finally {
  await browser.close();
}
