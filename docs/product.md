# From a delivery change to a shift decision

**Customer** · A production planner with a booked machine and a material dependency. **Decision** · Can an inspected job run in the threatened slot while the original order still meets its commitment?

The [Nox quote page](https://noxmetals.com/quote) already presents pricing and delivery information. The [public API](https://noxmetals.com/api-docs) documents order tracking. The proposed shop-side extension links a shipment to a work order, applies an inspection buffer, and checks whether another job can cover the shift. It leaves quoting, factory nesting and checkout with the supplier. A production integration would need reliable purchase-line mapping, a verified carrier estimate, shop calendars and supervisor approval. The demo simulates the event. The sandbox adapter does not retrieve orders.

**Discovery question** · When a delivery last moved, how did the scheduler identify the affected machine, and what prevented a swap? Replay past exceptions with permission. Measure time to a correct decision and missed commitments. Track false alarms and rejected swaps before claiming any downtime reduction.

## Background · earlier buyer workflow

**Decision owner** · A purchaser supplying two scheduled machining jobs at one receiving dock. The buyer can defer a job, pay for freight or split deliveries, but cannot waive a quality requirement.

**Hypothesis** · A buyer comparing fulfillment options may still have to reconcile ship dates, internal receiving deadlines and quality evidence across several screens. Bringing these checks into one draft could speed up review and make suitable drops easier to use. We have no evidence that every buyer experiences this friction or that existing Nox tools lack these checks.

## Why this boundary

Nox describes [online price and ship dates, certificates and order tracking](https://noxmetals.com/about). Its [ship-date article](https://noxmetals.com/blog/aluminum-suppliers-instant-ship-dates) makes the distinction between a specific ship commitment and a general lead time valuable to a planner. The buyer still needs a receiving date. A Wednesday dispatch with two weekdays of transit misses a Thursday requirement.

The [purchasing guide](https://noxmetals.com/blog/new-purchasing-manager-guide) describes specification and mill certificate checks. The [quality policy](https://noxmetals.com/quality-policy) emphasizes conformity, accurate cutting and delivery. The prototype treats missing evidence as a blocker under this shop’s policy. A verified match still requires inspection when material arrives.

[Zane Hengsperger’s FactOS walkthrough](https://www.linkedin.com/posts/zanehh_a-deep-dive-into-factos-our-industrial-superintelligence-activity-7506835174408470529-UGy7) describes forecasting, quoting, scheduling and shop-floor handling. [Nox’s procurement article](https://noxmetals.com/blog/ai-metal-procurement) discusses batching and leftover economics. Those decisions belong with the supplier. The buyer can compare actual offered totals and availability without guessing yield, applying a second drop credit or predicting machine capacity. The optional cut lab is deliberately isolated.

## Public contract and simulation boundary

The [public API documentation](https://noxmetals.com/api-docs) informs the following behavior. The buying desk simulates the states below. The separate shop-floor sandbox adapter can check health and, with an authorized test key, query the plate catalog and price estimates. It cannot submit RFQs or orders.

| Documented workflow | What the demo does |
|---|---|
| Cut RFQs return 202 for asynchronous pricing. Poll by ID or listen for rfq.priced. Drop listings and immediate drop quotes are separate. | Start after pricing. Expire and refresh to see the immediately priced drop while the two cut requests wait. A manual event advances the simulation. Pending prices cannot enter a draft. |
| Quote expiry uses quote_expires_at. Orders refer to a quote_id and option_id. | Refuse at or after the timestamp. Invalidate drafts on expiry. Use combined ground or express as mutually exclusive options, or pair a drop quote with a distinct balance quote. |
| Order submission requires an Idempotency-Key. Terms and card have different states. Order status and fulfillment are available by ID. | Simulate terms receipt only, with one PO per quote. No API calls, payment, retry engine or guarantee of atomic split ordering. A real adapter would persist one key per intent, reconcile ambiguous outcomes and stop if the second purchase fails. |

## Shop assumptions and failure modes

- Fixed, synthetic requirements in inches. The example drop is an exact match to one blank. Require exact alloy, temper, thickness, dimensions and count. No substitution, recutting, melt-origin determination or compliance certification. Cut material evidence is assumed cleared. The report event represents a shop reviewer’s decision, not an API guarantee of pre-order certificates.
- Each price represents a whole option. Freight is counted once per shipment. Taxes, handling, extra receiving labor and the cost of delay are excluded. A split adds a delivery and creates two failure points. A buyer may require one shipment even if that costs more.
- Reject missing evidence, incompatible material, missing coverage, expired prices and missed deadlines before ranking by modeled total, then shipment count. If none qualify, hold. Never imply a checkout or guaranteed arrival.
- Transit counts weekdays after dispatch and skips weekends. No holidays, carrier cutoffs or inspection allowance. The simulated delay adds two weekdays to PO-410 only. There is no real tracking feed, ERP integration, or persistent audit log. A production pilot needs explicit ownership for late jobs, human approval, and a reliable link between quote, heat, receipt and job.

## How to test the product hypothesis

Replay matched past purchasing tasks with permission in a read-only pilot. Compare the existing process and prototype in alternating order. Measure median time from complete requirements to an approvable draft and the share of jobs with conforming material received by the required date. Record incomplete tasks, overrides, expedited freight, receiving workload, documentation holds and late exceptions missed. Track eligible drop offers accepted separately from raw drop sales. Reject a faster flow that makes quality escapes more likely. No measured customer impact is claimed.

### Three discovery questions

1. **Purchasing** · Walk me through the last quote where the least expensive option lost. Which deadline, document or freight term changed your choice?
2. **Quality and receiving** · For a remnant, what evidence can you verify before ordering, what must wait for delivery, and who releases the job?
3. **Scheduling** · When a shipment slipped last time, how did you identify the affected work orders and how much notice would have changed the schedule?

![Two simulated purchase orders with a delay affecting only the fixture job](tracking.png)
