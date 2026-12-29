## Earlier experiments

The earlier purchasing prototype and cut planner are excluded from the main walkthrough. For engineering reference only, open /?archive for the buyer workflow or /?lab for the cut planner.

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

**Search.** The pure TypeScript engine in `src/archive/planner.ts` expands quantities and puts rush lines ahead of normal lines in every trial. Five rules each run twice. Horizontal-first prefers original orientation. Vertical-first prefers rotation when allowed. These paired choices sample ten strategies, which can produce duplicate layouts.

- Rack order uses the first feasible rectangle, in sheet and free-space creation order. Its horizontal trial is the baseline.
- Large first, small first and long edge sort by descending area, ascending area or descending longest edge. Placement favors lower incremental charge (opened stock costs zero extra), then smaller free area.
- Tight fit uses descending area but considers smaller free space before incremental charge. Stable ties retain input order.

**Selection.** Compare rush pieces filled, total pieces filled, delivered area, lower full-sheet charge, less scrap plus gap loss, then smaller opened area, in that order. Exact ties keep the earlier trial. This can favor several small pieces over one large order, or lower total output to protect rush work. With equal rush fulfillment the selected plan cannot fill fewer pieces than baseline. If both finish the batch, selected stock cost cannot be higher.

**Geometry.** Place at top left, split across the whole free rectangle, then trim the occupied strip in the other direction. The two remaining rectangles are disjoint. Each split deducts the gap up to the available trim. A flush edge needs no margin. A narrow residual strip smaller than the gap is entirely lost. Coordinates start at top left and are local to each sheet. The planner never merges free spaces or backtracks. An unplaced piece can indicate a missed arrangement.

**Accounting.** Opened area = part area + reusable rectangles + smaller scrap + gap loss. Both sides must meet the reuse minimum. Yield divides part area by opened area. Unused includes all three non-part categories. Reusable classification gives no monetary credit. Stock cost charges opened IDs once at their entered prices. Partial costs omit missing work. There is no claim of real savings or customer pricing.

## Archived screenshots

[Shop floor](shop.png) · [Purchasing](buyer.png) · [Tracking](tracking.png)
