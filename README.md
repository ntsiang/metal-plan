# Metal Plan | Planning around late metal deliveries

A machine shop buys metal from a supplier like Nox Metals and turns it into parts for customers. Each job has a machine reserved for a specific day. If the metal arrives late, the person planning the work has to decide what to run instead.

Metal Plan helps that planner answer one question. **Can we keep the machine busy and finish both jobs on time without buying more metal?**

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
2. Select **Review materials**. The $137 option includes delivery by Thursday, leaving time for inspection. The other options show why they were ruled out.
3. Select **View J41 on schedule**, then **Preview swap · J12**. Check both deadlines and select **Apply swap**. The board should show **0 at risk**.

Use **Reset → Reset schedule** to replace local edits with the original example.

## Tests and scope

Run `npm test` for unit tests. With Google Chrome installed, `npm run verify` also checks types, builds the app and runs browser and accessibility tests.

This independent, AI-assisted prototype uses fictional jobs and a simulated NoxDrops stock listing. It saves changes in your browser. It has no live connection to Nox and cannot place orders or operate machines.
