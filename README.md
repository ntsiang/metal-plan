# Metal Plan

**Which order gets both jobs to receiving on time, with the right paperwork, at the lowest landed cost?**

Metal Plan starts at a machine shop’s buying desk. Compare a combined cut order with an exact-size remnant and a separate cut order. Change deadlines, check documentation, review an unsent draft and follow a simulated shipment exception.

[Product brief and discovery plan](docs/product.md) · [Tracking screenshot](docs/tracking.png)

![Two jobs with three fulfillment options, including a drop held for a mill report](docs/buyer.png)

Independent AI-assisted portfolio prototype. All quotes, stock, documents, jobs, prices and shipments are synthetic. No affiliation with any manufacturer or vendor. No external requests from the app, authentication, purchases or machine output.

## First minute

1. **0–15 seconds** · Ground ships Wednesday but arrives Friday. J41 needs material Thursday. Express costs $528 including freight. Change J41 to March 5 to see $455 ground qualify, then restart.
2. **15–30 seconds** · Click **Simulate verified report**. The $432 split becomes eligible. Uncheck **Allow two shipments** to see what single-delivery receiving costs, then recheck it.
3. **30–45 seconds** · Review the draft. Advance to expiry. Refresh the quotes and simulate a pricing response. The drop prices immediately but the complete plan waits for cut pricing. Both orders need review again.
4. **45–60 seconds** · Review the new draft, simulate PO receipt, then delay PO-410. J41 is at risk. J42 still has its material scheduled on time. The buyer knows which job to escalate.

The buying desk uses inches and a fixed March 2027 clock. Switching views resets state. **Cut lab** opens a separate millimetre-based teaching tool. It has no influence on buyer prices or delivery estimates.

## Run locally

Use Node 24+ and npm (tested with Node 25.8). Run these inside the project directory.

```sh
npm ci
npm run dev
```

Open the printed loopback URL, normally http://127.0.0.1:5173/. No credentials, API keys or external services. Fonts ship locally. Changing examples, resetting or refreshing discards edits. Stop the server with Ctrl-C.

## Optional cut lab walkthrough

1. **Remnant reuse** — compare Selected and Baseline. Both fill six pieces. Rotating B fits four rectangles on R02. Two widths plus the gap take 1,183 of 1,200 mm, and two rows take 783 of 800 mm. Both plans use R03 for C. Charging $98 for R02 instead of $210 for S01 lowers modeled stock cost from $284 to $172. Yield rises from 53.6% to 90.7%. This comparison is against a synthetic first-fit rule.
2. **Turn rotation off.** The large-first horizontal trial opens two sheets for A and B. Trying the baseline and vertical cuts keeps the selected batch at $284 instead of $382. Inspect the map and expand a placement list to trace a line back to stock.
3. **Rush order** — one wide urgent blank competes with four smaller pieces. Clear Rush on B. Watch the filled count move from one to four. Comparing just dollars here would conceal missing work.
4. **Grain & shortages** — unlock A, then add stock for B using the matching material selector. C still exceeds the original remnant. **Shared plate** shows two orders on one plate. Try a 1,200 mm minimum side to reclassify leftovers.

## Cut lab references

- [An aluminum supplier’s explanation of guillotine cutting](https://noxmetals.com/blog/guillotine-cutting-aluminum-plate) and [its procurement overview](https://noxmetals.com/blog/ai-metal-procurement) informed the end-to-end splits, batch comparisons and separation of offcuts from lost material.
- [Fraunhofer SCAI’s AutoPanelSizer](https://www.scai.fraunhofer.de/en/business-research-areas/optimization/products/autopanelsizer.html) discusses grain constraints, useful remnant shapes and production time. The prototype includes orientation locks and a minimum side rule. A large total offcut area can still consist of unusable slivers.
- [Kinetic’s PrimeCut NE workflow](https://kineticusa.com/cutting-machines/software/primecut-ne/) connects jobs, stock and reconciliation. The line-to-sheet summary, dimensions and coordinates support manual review before accepting a plan.

These are public workflow references. No proprietary implementation, live inventory, customer records, company branding or machine instructions are included.

## How to read a cut plan

Each rack entry is one finite sheet or remnant. Choose one of four material specifications, edit whole millimetres and whole USD charges, and set a gap from 0 to 50 mm. Limits are 50 sheets, 20 lines and 100 pieces per batch. A line lock overrides global rotation. The same alloy, temper and thickness are required. Stock may be shared across matching orders.

**Search.** The pure TypeScript engine in `planner.ts` expands quantities and puts rush lines ahead of normal lines in every trial. Five rules each run twice. Horizontal-first prefers original orientation. Vertical-first prefers rotation when allowed. These paired choices sample ten strategies, which can produce duplicate layouts.

- Rack order uses the first feasible rectangle, in sheet and free-space creation order. Its horizontal trial is the baseline.
- Large first, small first and long edge sort by descending area, ascending area or descending longest edge. Placement favors lower incremental charge (opened stock costs zero extra), then smaller free area.
- Tight fit uses descending area but considers smaller free space before incremental charge. Stable ties retain input order.

**Selection.** Compare rush pieces filled, total pieces filled, delivered area, lower full-sheet charge, less scrap plus gap loss, then smaller opened area, in that order. Exact ties keep the earlier trial. This can favor several small pieces over one large order, or lower total output to protect rush work. With equal rush fulfillment the selected plan cannot fill fewer pieces than baseline. If both finish the batch, selected stock cost cannot be higher.

**Geometry.** Place at top left, split across the whole free rectangle, then trim the occupied strip in the other direction. The two remaining rectangles are disjoint. Each split deducts the gap up to the available trim. A flush edge needs no margin. A narrow residual strip smaller than the gap is entirely lost. Coordinates start at top left and are local to each sheet. The planner never merges free spaces or backtracks. An unplaced piece can indicate a missed arrangement.

**Accounting.** Opened area = part area + reusable rectangles + smaller scrap + gap loss. Both sides must meet the reuse minimum. Yield divides part area by opened area. Unused includes all three non-part categories. Reusable classification gives no monetary credit. Stock cost charges opened IDs once at their entered prices. Partial costs omit missing work. There is no claim of real savings or customer pricing.

## Verification

```sh
npm test
npm run stress
npm run build
# In a second terminal while the dev server is running
npm run smoke -- http://127.0.0.1:5173/
```

The smoke script uses locally installed Google Chrome through Playwright Core. It exercises the actual interface at desktop and phone widths. Substitute the printed port when needed. To check the production build use `npx vite preview --host 127.0.0.1` after building and pass its URL instead.

- `buy.test.ts` covers the buying desk with seven cases spanning deadlines, expiration, freight, eligibility and exceptions.
- `planner.test.ts` contains 18 tests including 100 generated geometry cases, exact gap boundaries, grain locks, rush conflicts, malformed values, tie behavior and greedy failures.
- `stress.ts` uses seed 20261222 for 5,000 batches and checks all 50,000 layouts for bounds, separation, material, rotation, quantity, charge and area invariants. Against baseline, 1,491 batches filled more pieces, 156 improved urgent counts and 16 traded total quantity for higher rush fulfillment. These categories overlap. In the 674 baseline-complete batches, 331 had lower selected charges. This deliberately varied sample is not a production forecast.
- The same command reports median, p95 and maximum solver time for 100 repetitions after ten warmups on a fixed 100-piece, 50-sheet input. This excludes React rendering and is hardware dependent. Work scales roughly with pieces × (sheets + pieces) per trial.

## Scope and authorship

The local buying model is in `buy.ts` and the interactive workflow in `Buyer.tsx`. React renders the cut editor and SVG layouts in `main.tsx`. Edit `demo.ts` for the examples. AI assistance generated the initial code, enhancements, tests and documentation at the project owner's direction. The planning rules themselves are deterministic.

This is a decision aid for learning. It cannot certify manufacturability or optimality. No scheduling, labor, handling, clamping, tolerances, edge trim rules, material certification, reservation system, persistence or machine output. Before practical use, validate cut sequences and stock against shop constraints, compare against historical decisions with permission, and require human review.
