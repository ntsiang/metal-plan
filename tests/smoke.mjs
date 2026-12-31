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
    await button("Edit").click();
    await p.getByLabel("Expected arrival").fill("2027-03-04");
    await button("Save order").click();
    await p.getByText(/0 at risk/).waitFor();
    await button("Undo").click();
    await button("At risk (1)").click();
    await p.locator(".risklist button").click();
    await checkWidth();
    await button("At risk (1)").click();
    await button("Preview swap · J12").waitFor();
    await button("Review materials").click();
    const changeJob = async (id) => {
      await p.getByRole("button", { name: /^Change work order/ }).click();
      const dialog = p.getByRole("dialog", { name: "Choose work order" });
      await dialog
        .getByRole("button", { name: new RegExp("^" + id + " ·") })
        .click();
      await p.getByText("SHOP WORK ORDER · " + id).waitFor();
    };
    await changeJob("J42");
    await p.getByText("No lot meets every requirement.").waitFor();
    await changeJob("J40");
    await button("Production").click();
    await p.locator("#inspector").getByText("Spindle brackets").waitFor();
    await button("Materials").click();
    await changeJob("J41");
    assert.equal(await p.getByText(/sandbox|price a batch/i).count(), 0);
    await p.getByText("Nox API · Simulated").waitFor();
    await p.getByText(/demo assumptions/).waitFor();
    await p.getByText(/Meets requirements/).waitFor();
    await p.getByText(/Fails these checks: Late arrival/).waitFor();
    await checkWidth();
    await p.getByText("D-204 · $137 total").waitFor();
    await p.getByText(/Edit plate requirement/).click();
    await p.getByLabel("Pieces", { exact: true }).fill("2");
    p.once("dialog", (dialog) => dialog.accept());
    await button("Save requirement").click();
    await p.getByText("No lot meets every requirement.").waitFor();
    await button("Undo").click();
    await button("Review exception · D-172").click();
    await button("Flag for document verification").click();
    await p.getByText(/Follow-up · Document verification/).waitFor();
    await button("Undo").click();
    await button("Review exception · D-452").click();
    await button("Flag for engineering review").waitFor();
    await button("Cancel").click();
    await button("Review exception · D-319").click();
    await button("Confirm shift swap").click();
    await button("Select backup · D-319").waitFor();
    await button("Undo").click();
    await p.getByText("No backup selected.").waitFor();
    await button("Select backup · D-204").click();
    await button("Confirm backup").click();
    const plan = p.getByRole("region", { name: "Current supply plan" });
    await plan.getByText("Selected backup · D-204 · $137 total").waitFor();
    await plan.getByText(/PO-410 remains open/).waitFor();
    assert.equal(await p.locator(".backups").getByText(/D-204/).count(), 0);
    await checkWidth();
    await button("Production").click();
    await p.getByText(/0 at risk/).waitFor();
    await button("Undo").click();
    await button("Review materials").click();
    await button("Select backup · D-204").waitFor();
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
    assert.deepEqual(outside, []);
    assert.deepEqual(errors, []);
    console.log(width, "passed");
    await p.close();
  }
} finally {
  await browser.close();
}
