# Apex Precision · Material readiness for a machine shop

A production planner needs to know whether a delayed aluminum plate will leave a machine idle. This local React and TypeScript prototype connects a simulated supplier update to a work order, checks the inspection window and previews a two-job swap.

**[Visual reviewer guide](docs/reviewer.html)** · [Engineering notes](docs/engineering.md) · [Optional sandbox](docs/sandbox.md)

Open `docs/reviewer.html` from a checkout in a browser. It works offline. GitHub’s file viewer shows HTML source.

```mermaid
flowchart LR
    A[Supplier order update] --> B[Refresh arrival estimate]
    B --> C[Match PO-410 to job J41]
    C --> D{Ready by Friday after inspection?}
    D -->|Yes| E[Keep the shift]
    D -->|No| F[Review backup stock and B12]
    F --> G[Planner approves a local swap]
```

## Run

Use Node.js 24 LTS or newer and npm. From the repository root run

```sh
npm ci
npm run dev
```

Open the printed address, normally http://127.0.0.1:5173/. No credentials are required. Use a fresh browser profile for the sample. **Reset → Reset schedule** replaces saved work orders on this browser origin. Stop with Ctrl+C.

## Review in two minutes

1. The board opens **after** the delay. Go to **Activity → Start replay** to rewind PO-410 to Wednesday, March 3, 2027. Select **Advance shipment**. Friday delivery plus one inspection weekday makes Monday the earliest start.
2. **Review schedule → At risk → J41 → Review materials**. Thursday was the last usable dock date. D-204 costs a simulated $137 including freight. D-172 lacks evidence and D-319 arrives late. The original purchase order remains open.
3. **View J41 on schedule → Preview swap · B12 → Apply swap**. The inspected spacers move to Friday and J41 moves to Monday. Expect zero jobs at risk. Reload to check persistence. Inspection must still pass.
4. Try a failure case. Reset, edit J41’s **Finish by** to March 5 and save. The swap disappears because Monday would miss the deadline.

![Sample production board showing the affected shift](docs/shift.png)

## Verify

```sh
npm run verify
```

Requires **Google Chrome** installed locally. This runs the unit tests, strict TypeScript check and build, then starts an isolated loopback preview for the origin check, desktop and mobile Chrome workflows and automated accessibility checks. It stops the preview afterward. No separate dev server or credentials needed.

| Command | Scope |
| --- | --- |
| `npm test` | Node tests with synthetic fixtures, including schedule, supplier and earlier planning rules |
| `npm run build` | Type-check application and tests, then bundle into dist |
| `npm run smoke -- http://127.0.0.1:5173/` | Browser interactions against an already running app |
| `npm run a11y -- http://127.0.0.1:5173/` | Selected axe checks against a running app |
| `npm run stress` | Seeded geometry checks for the [archived cutting experiment](docs/experiments.md) only |

## Review boundaries

Start with [board.ts](src/board.ts) for dates and swaps, [supply.ts](src/supply.ts) for material and event rules and [tests/smoke.mjs](tests/smoke.mjs) for the full workflow. [Product assumptions](docs/product.md) explain the customer hypothesis.

The schedule, comparisons and local edits run in the browser. Shipment events, tracking, freight, prices and documents in the replay are fictional. Optional Nox sandbox requests are user-triggered. There is no live webhook receiver, ERP synchronization, purchase submission or machine dispatch. One shift per job, weekdays only, no holidays. A planner must verify capacity, staffing, tooling and quality. Use synthetic data in one tab.

Independent portfolio project, unaffiliated with Nox. The project owner directed the use case and iterations. AI assisted substantially with implementation, tests, research and documentation.
