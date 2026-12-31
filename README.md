# Metal Plan | Planning around late metal deliveries

A machine shop buys metal from a supplier like Nox Metals and turns it into parts for customers. Each job has a machine reserved for a specific day. If the metal arrives late, the person planning the work has to decide whether to change the schedule or source a replacement.

Metal Plan helps that planner answer one question. **Should we buy earlier stock or move another job into the shift?**

The **Production** page shows which jobs are at risk. It adds the shop’s inspection time to the expected delivery date and checks whether another job can take the shift. The **Materials** page compares replacement stock by price, delivery date and the job’s material requirements.

## The example you’ll see

Machine 2 is booked to make a base plate on Friday. The aluminum arrives Friday, but the shop needs one working day to inspect it. That means the earliest the shop can start is Monday.

Monday’s job uses the same machine, and its material has already passed inspection. The planner can compare buying a replacement plate for $137 with switching the two jobs.

| Machine 2 | Friday | Monday |
| --- | --- | --- |
| Original schedule | Job 41 is waiting for inspection | Job 12 makes spacers |
| Proposed schedule | Job 12 makes spacers | Job 41 makes the base plate |

## Run the demo

Install Node.js 24 or newer. Open a terminal in the project folder and run

```sh
npm ci
npm run dev
```

Open the address printed in the terminal. For a one-page walkthrough, open [docs/reviewer.html](docs/reviewer.html) in a browser from your local copy. The sample schedule loads automatically. No sign-in or API key is needed.

1. In **Production**, select **J41** (Job 41) on **CNC 02** (Machine 2). Compare the booked shift with the earliest start.
2. Select **Review materials**. Under **Select backup · D-204**, check the $137 total and choose **Confirm backup**. Production now expects the plate on Thursday. The Friday shift fits, but inspection is still required. Select **Undo** in Materials.
3. Choose **Review exception · D-319**. This $121 plate arrives Friday, just like the original order. **Confirm shift swap** moves Job 12 to Friday and Job 41 to Monday. Open **Production** to see **0 at risk** with the original order. Both shifts change together.

## Other decisions to try

Use **Undo** before trying another option. **Reset → Reset schedule** in Production restores the sample jobs. Changes persist in this browser, while Undo lasts until reload.

- **D-172** lacks documentation. **D-452** has the wrong alloy and size. Review either exception to flag a follow-up locally. One flag is kept per job. No request is sent and the failed checks still apply.
- **Edit plate requirement** lets the shop enter an approved revision. Saving clears the supply estimate, backup and flag, puts the job on hold and checks stock again. The prototype assumes approval happened outside the app.
- A selected backup allocates pieces locally and updates the expected arrival. The original purchase order stays open. The displayed price covers replacement material and freight only. It excludes any cost of cancelling or keeping the original order.

## Tests and scope

Run `npm test` for unit tests. With Google Chrome installed, `npm run verify` also checks types, builds the app and runs browser and accessibility tests.

This independent, AI-assisted prototype uses fictional jobs and a simulated NoxDrops stock listing. Unit prices and inventory are examples. Freight, arrival dates and mill report availability are scenario assumptions. It saves changes in your browser. It has no live connection to Nox and cannot place orders or operate machines.
