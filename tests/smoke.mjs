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
    const text = () => p.locator("#results").innerText();
    const button = (name) => p.getByRole("button", { name, exact: true });
    const example = (name) =>
      p.getByLabel("Example batch").selectOption({ label: name });
    const checkWidth = async () =>
      assert.ok(
        await p.evaluate(
          () =>
            document.documentElement.scrollWidth <= innerWidth &&
            innerWidth <= screen.width,
        ),
      );
    await p.getByRole("heading", { name: "Production schedule" }).waitFor();
    await checkWidth();
    await button("Preview swap · B12").click();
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
    await button("New order").click();
    await p.getByLabel("Job ID").fill("A55");
    await p.getByLabel("Part name").fill("Drive plate");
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
    await button("Remove").click();
    await button("Confirm removal").click();
    await button("Reset").click();
    await button("Reset schedule").click();
    await checkWidth();
    await button("Activity").click();
    await button("Start replay").click();
    await p.getByText("On schedule", { exact: true }).waitFor();
    await button("Simulate tracking outage").click();
    await button("Retry tracking").click();
    await button("Repeat shipment update").click();
    await button("Send earlier update").click();
    await p.getByText(/Already received/).waitFor();
    await p.getByText(/An earlier update arrived late/).waitFor();
    for (const title of [
      "Quote ready",
      "Automatic pricing failed",
      "Sales team review needed",
      "Delivery options changed",
      "Quote status changed",
    ]) {
      await p.getByLabel("Sample quote update").selectOption({ label: title });
      await button("Show quote update").click();
      await p.getByRole("status").getByText(title, { exact: true }).waitFor();
    }
    assert.doesNotMatch(
      await p.locator("main:visible").innerText(),
      /rfq[.]|order[.]status|evt-|2027-03-/,
    );
    await checkWidth();
    await button("Review schedule").click();
    await button("At risk (1)").click();
    await p.locator(".risklist button").click();
    await checkWidth();
    await button("At risk (1)").click();
    await button("Preview swap · B12").waitFor();
    await button("Review materials").click();
    await p.getByText("Candidate for review").waitFor();
    await checkWidth();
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
    await p.goto(origin + "/?archive");
    await p.getByText("Production board", { exact: false }).first().waitFor();
    await checkWidth();
    await button("Preview job swap").click();
    await p.getByText("Spacers proposed for Friday").waitFor();
    await button("Undo proposal").click();
    await p.getByRole("button", { name: /Source from Nox/ }).click();
    await p.getByRole("heading", { level: 2 }).waitFor();
    await p.evaluate(() => document.fonts.ready);
    await checkWidth();
    const decision = () => p.locator("#decision").innerText();
    const click = async (name) => p.getByRole("button", { name }).click();
    assert.match(await decision(), /Express · .528/);
    await p.getByLabel("J41 receive by").fill("2027-03-05");
    assert.match(await decision(), /Ground · .455/);
    await p.getByRole("radio", { name: "Select Express" }).check();
    assert.match(await decision(), /Express · .528/);
    await click("Review purchase");
    assert.match(await decision(), /Q80-0 \/ express/);
    await click("Edit requirements");
    await click("Add shop requirement");
    assert.match(await decision(), /Hold for review/);
    await p
      .locator(".job")
      .filter({ hasText: "J43" })
      .locator("summary")
      .click();
    const added = p.getByRole("group", { name: "J43 specifications" });
    await added.getByLabel("Job name").fill("Extra brackets");
    await added.getByLabel("Quantity").fill("2");
    await p.getByLabel("J43 receive by").fill("2027-03-08");
    assert.match(await decision(), /Ground ·/);
    await added.getByRole("button", { name: "Remove J43" }).click();
    assert.match(await decision(), /Ground · .455/);
    await p.getByLabel("J41 receive by").fill("2027-03-02");
    assert.match(await decision(), /Hold for review/);
    await click("Restart demo");
    await click("Review purchase");
    await click("Advance to expiry");
    assert.match(await decision(), /window closed/);
    await click("Refresh quotes");
    assert.match(await decision(), /Waiting for cut/);
    await click("Simulate pricing response");
    assert.match(await decision(), /Express · .540/);
    await click("Simulate verified");
    assert.match(await decision(), /Drop . cut · .432/);
    await p.getByLabel("Allow two").uncheck();
    assert.match(await decision(), /Express/);
    await p.getByLabel("Allow two").check();
    await click("Review purchase");
    assert.match(await decision(), /Draft 2/);
    await checkWidth();
    await click("Simulate PO receipt");
    await click("Simulate PO-410 delay");
    assert.match(await decision(), /J41 · At risk/);
    assert.match(await decision(), /J42 · Within deadline/);
    await checkWidth();
    await click("View production impact");
    await p
      .locator(".work")
      .filter({ hasText: "J41" })
      .getByText("At risk")
      .waitFor();
    await p
      .locator(".work")
      .filter({ hasText: "J42" })
      .getByText("Inbound")
      .waitFor();
    assert.deepEqual(outside, []);
    await p.getByRole("link", { name: "Cut lab" }).click();
    await p.locator("#results h2").waitFor();
    assert.match(await text(), /112 less/);
    await button("Baseline").click();
    await p.getByRole("img", { name: "S01 cut layout" }).waitFor();
    await p.getByLabel("Allow 90").uncheck();
    assert.match(await text(), /Equal modeled/);
    await p.getByLabel("Gap (mm)").fill("-1");
    await p.getByRole("alert").waitFor();
    await button("Reset demo").click();
    assert.equal(await button("Selected").getAttribute("aria-pressed"), "true");
    await p.getByLabel("Qty").first().fill("");
    assert.match(await text(), /positive whole/);
    await button("Reset demo").click();
    await p.getByLabel("Cost $").nth(1).fill("230");
    assert.match(await text(), /Equal modeled/);
    await button("+ Add line").click();
    await button("Remove D").click();
    await button("Remove A").click();
    await p.getByLabel("Material B").waitFor();
    assert.match(await text(), /B · 2/);
    await example("Rush order");
    assert.match(await text(), /3 unplaced|4 unplaced/);
    assert.doesNotMatch(await text(), /less in modeled/);
    await p.getByLabel("Rush").nth(1).uncheck();
    assert.match(await text(), /1 unplaced/);
    await example("Grain & shortages");
    for (const reason of [
      "Rotation restricted",
      "No matching",
      "Exceeds stock",
    ])
      assert.ok((await text()).includes(reason));
    await checkWidth();
    await p.getByLabel("Lock orientation").first().uncheck();
    assert.match(await text(), /R02 × 1/);
    await button("Remove R02").click();
    assert.match(await text(), /1–50 sheets/);
    await button("+ Add sheet").click();
    assert.match(await text(), /P1 ×/);
    await example("Shared plate");
    await p.getByLabel("Min. reuse side").fill("1200");
    assert.match(await text(), /Reusable 0 m²/);
    await p.getByText("How the plans are compared").click();
    await checkWidth();
    assert.deepEqual(errors, []);
    console.log(width, "passed");
    await p.close();
  }
} finally {
  await browser.close();
}
