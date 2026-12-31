import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const ctx = await browser.newContext();
  ctx.setDefaultTimeout(3500);
  const url = process.argv[2] || "http://127.0.0.1:5173/";
  const buyer = await ctx.newPage(),
    planner = await ctx.newPage();
  const click = (page, name) =>
    page.getByRole("button", { name, exact: true }).click();
  for (const page of [buyer, planner]) {
    await page.goto(url);
    await page.getByRole("heading", { name: "Production schedule" }).waitFor();
  }
  await click(planner, "Preview swap · J12");
  await click(buyer, "Materials");
  await click(buyer, "Review D-319");
  await click(buyer, "Simulate purchase");
  await buyer.getByRole("heading", { name: /SIM-J48/ }).waitFor();
  await click(planner, "Apply swap");
  const conflict = await planner.getByRole("alert").count();
  await buyer.reload();
  await click(buyer, "Materials");
  await click(buyer, "Current orders");
  assert.equal(
    await buyer.getByRole("button", { name: /SIM-J48/ }).count(),
    1,
    "A stale tab overwrote the purchase",
  );
  assert.equal(conflict, 1);
  await click(planner, "Reload latest schedule");
  await click(planner, "Preview swap · J12");
  await click(planner, "Apply swap");
  await planner.reload();
  await planner.getByText(/0 at risk/).waitFor();
  await click(planner, "Materials");
  await click(planner, "Current orders");
  await planner.getByRole("button", { name: /SIM-J48/ }).waitFor();
  console.log("Two-tab purchase, stale schedule, retry and reload passed");
} finally {
  await browser.close();
}
