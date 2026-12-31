# Engineering review

## Follow one update

1. [main.tsx](../src/main.tsx) loads the schedule by default. Earlier experiments are behind query parameters and a separate [React lazy](https://react.dev/reference/react/lazy) import.
2. [Materials.tsx](../src/Materials.tsx) displays the selected work order. [supply.ts](../src/supply.ts) subtracts inspection weekdays from the booked shift and screens sample lots against that cutoff. Arrival estimates are entered locally.
3. [board.ts](../src/board.ts) checks both jobs under the proposed dates before committing a swap. [Shift.tsx](../src/Shift.tsx) owns edits, local persistence and ten undo steps. Undo restores work orders only. CSV exports a summary and cannot restore the workspace.
4. [nox.ts](../src/nox.ts) models a subset of the [NoxDrops listing](https://noxmetals.com/api-docs) using local fixtures. Freight, arrival and mill report availability are separate scenario assumptions. No API key or supplier connection is used.

## Why these checks exist

| Boundary | Engineering choice | Evidence |
| --- | --- | --- |
| Reproducibility | [npm ci](https://docs.npmjs.com/cli/v11/commands/npm-ci/) installs from the lockfile. Native [Node TypeScript](https://nodejs.org/api/typescript.html) execution strips types, so build runs tsc separately. | [package scripts](../package.json) and [strict options](../tsconfig.json) |
| Shop data | Browser storage is untrusted. Validate jobs, structured dimensions, dates and duplicate slots on load. Storage is origin-specific and unencrypted. | [Board tests](../tests/board.test.ts) |
| Supplier boundary | Local plate fixtures only. Reject invalid sizes and quantities and retain unknown origin. | [Fixture checks](../tests/nox.test.ts) and [material tests](../tests/supply.test.ts) |
| Browser isolation | Follow [Playwright isolation guidance](https://playwright.dev/docs/best-practices) with fresh contexts per viewport. Block off-origin requests during smoke tests and exercise the production bundle. | [Smoke workflow](../tests/smoke.mjs), [accessibility checks](../tests/accessibility.mjs) |
| Usability | Use explicit status text and preview both deadlines. Automated checks cover selected states. Keyboard, screen reader and real planner testing remain necessary. | [Design research](frontend.md) |

## What could invalidate the recommendation?

A single PO can feed several jobs. The prototype has one example mapping, exact plate sizes and one machine per job. A partial shipment, holiday, shared fixture or missing operator could invalidate the preview. Receipt checks are manual attestations. The app stores a status, without document evidence or an approval trail. The $137 alternative is illustrative and proves no savings.

For a customer pilot, begin read-only with one machine group. Map purchase lines, quantities and split receipts to work orders. Reconcile against the shop’s system of record. Require authenticated event delivery, durable deduplication, stale-data handling, customer isolation and approval history before enabling writes. Compare decision time, missed commitments, rejected suggestions and unmatched lines against the prior process.
