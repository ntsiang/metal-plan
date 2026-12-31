# Metal Plan

Metal Plan helps a machine shop buy plate for upcoming jobs and schedule work around deliveries. A buyer compares simulated Nox offers against the shop’s specifications and inspection deadline. Once a purchase order exists, the planner works with that delivery.

## Run locally

Use Node.js 24 or newer. In the project folder run

```sh
npm ci
npm run dev
```

Open the local address printed in the terminal. No account or API key is needed. A [visual walkthrough](docs/reviewer.html) is included. Open it in a browser from your local copy.

## Try the workflow

1. Open **Materials → Needs ordering**. Job 48 needs one 6061-T651 plate by March 9. Compare two leftover plates (NoxDrops) with a standard cut-to-size quote. Prices include freight.
2. Choose **Review D-319 → Simulate purchase**. The $121 order opens in **Current orders**, a read-only view. Job 48 leaves the purchasing queue and appears in **Production** with an expected arrival of March 5.
3. Return to **Needs ordering**. Job 49 needs four plates and the available lot only has three. Select **Simulate quote request** to see a full-quantity quote. Job 50 shows how a request looks while pricing is pending.
4. In **Production**, select **At risk** and Job 41. Its existing order arrives Friday, March 5. Inspection takes one business day. Choose **Preview swap · J12 → Apply swap** to run the inspected spacer job Friday and Job 41 Monday. Both deadlines hold.

**New material request** reserves a machine shift while the buyer sources plate. **Log existing order** records a purchase already made. Receiving and inspection happen in Production. **Reset → Reset schedule** restores the eight ordered jobs and three requests, replacing browser-local edits.

## Verify and scope

Run `npm test` for unit tests. With Google Chrome installed, `npm run verify` also checks TypeScript, builds the app and runs desktop, mobile and accessibility checks.

Independent AI-assisted portfolio project. The Nox API is simulated locally. Inventory, pricing, freight, documents and dates are fictional. The demo uses fixed March 2027 scenarios, exact dimensions, one lot per job and weekday inspection time. Cut pricing uses illustrative volume rates. Pending requests do not poll a service. No orders are transmitted and no machines are controlled.

The test suite includes 10,000 seeded purchase requests across 100 inventory batches. Browser checks cover purchase and scheduling flows, read-only orders, narrow screens and a stale-tab conflict. Use one active tab for edits. Browser storage has no shared server or multi-user locking.
