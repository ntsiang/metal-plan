import { chromium } from "playwright-core";
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [1440, 375]) {
    const p = await browser.newPage({ viewport: { width, height: 900 } });
    await p.goto(process.argv[2] || "http://127.0.0.1:5173/");
    await p.locator("h1:visible").waitFor();
    await p.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });
    for (const action of [
      "",
      "Log existing order",
      "Preview swap · J12",
      "Reset",
      "Materials",
      "New material request",
      "Review D-319",
      "Current orders",
    ]) {
      if (action)
        await p
          .getByRole("button", { name: action, exact: true })
          .click({ timeout: 3000 });
      const bad = await p.evaluate(async () =>
        (
          await window.axe.run({
            runOnly: {
              type: "tag",
              values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
            },
          })
        ).violations.map((v) => [
          v.id,
          v.nodes[0].target,
          v.nodes[0].failureSummary,
        ]),
      );
      console.log(width, action || "Schedule", bad);
      if (bad.length) process.exitCode = 1;
      if (action) await p.keyboard.press("Escape");
    }
    await p.close();
  }
} finally {
  await browser.close();
}
