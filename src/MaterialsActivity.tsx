import { date, transit } from "./buy.ts";
import { useState } from "react";
import { samples, issue, move, exchanges, type Work } from "./board.ts";
import { Supplier } from "./Supplier";
import {
  trackingUpdate,
  checks,
  cleared,
  requirement,
  line,
  blockers,
  drops,
  classify,
  events,
  type Delivery,
  type Spec,
} from "./supply.ts";
import "./supply.css";
type Props = {
  list: Work[];
  save: (w: Work, msg: string) => void;
  show: (w: Work) => void;
};
const empty: Spec = {
  alloy: "",
  temper: "",
  qty: 1,
  t: 0,
  w: 0,
  h: 0,
  origin: "",
  spec: "",
  compliance: "",
  mtr: true,
};
function Stock({
  job,
  s,
}: {
  job: NonNullable<ReturnType<typeof line>>;
  s: Spec;
}) {
  const [msg, say] = useState("");
  const [rows, set] = useState<
    Awaited<ReturnType<typeof import("./nox.ts").stock>>
  >([]);
  async function query() {
    say("Checking…");
    set([]);
    try {
      const r = await fetch("/local/nox", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ drops: true, jobs: [job] }),
      });
      const data = await r.json();
      if (!r.ok) throw Error();
      say(
        !data.configured
          ? "No sandbox key configured."
          : data.rows.length
            ? "Exact size and quantity matches · confirm freight, arrival and mill report separately."
            : "No exact matches in first 20 results.",
      );
      set(data.rows ?? []);
    } catch {
      say("Sandbox stock unavailable.");
    }
  }
  return (
    <>
      <button disabled={msg === "Checking…"} onClick={query}>
        Check sandbox drops
      </button>
      <div role="status">{msg}</div>
      {rows.map((r) => (
        <div className="lot" key={r.id}>
          {r.id} · {r.qty} available ·{" "}
          {r.price === null ? "Price unknown" : "$" + r.price + " each"}
          <p>
            {r.compliance || "Unknown"} / {r.origin || "Unknown"} /{" "}
            {r.spec || "Unknown"}
          </p>
          {(["origin", "spec", "compliance"] as const).some(
            (k) => s[k] && s[k] !== r[k],
          )
            ? "Blocked · sourcing mismatch"
            : "Pending verification"}
        </div>
      ))}
    </>
  );
}
function Plate({ w, save }: Pick<Props, "save"> & { w: Work }) {
  const original = requirement(w);
  const [s, set] = useState(original ?? empty);
  const [ticks, tick] = useState<boolean[]>([]);
  const manual = !original && JSON.stringify(s) === JSON.stringify(empty);
  const dirty = JSON.stringify(original) !== JSON.stringify(s);
  const j = line(w, s);
  return (
    <>
      <section>
        <small>01 / PLATE REQUIREMENT · INCHES</small>
        <div className="specgrid">
          {(
            [
              "alloy",
              "temper",
              "t",
              "w",
              "h",
              "qty",
              "origin",
              "spec",
              "compliance",
            ] as const
          ).map((k, i) => (
            <label key={k}>
              {
                [
                  "Alloy",
                  "Temper",
                  "Thickness",
                  "Width",
                  "Length",
                  "Pieces",
                  "Origin",
                  "Specification",
                  "Compliance",
                ][i]
              }
              <input
                maxLength={40}
                type={typeof empty[k] === "number" ? "number" : "text"}
                value={s[k] || ""}
                onChange={(e) =>
                  set({
                    ...s,
                    [k]:
                      typeof empty[k] === "number"
                        ? Number(e.target.value)
                        : e.target.value,
                  })
                }
              />
            </label>
          ))}
        </div>
        <label>
          <input
            type="checkbox"
            checked={s.mtr}
            onChange={(e) => set({ ...s, mtr: e.target.checked })}
          />{" "}
          Mill test report required
        </label>
        <p>
          Leave sourcing restrictions blank only if unrestricted. Saving
          replaces the material description and puts the kit on hold for review.
        </p>
        <button
          disabled={!dirty || !j}
          onClick={() =>
            save(
              {
                ...w,
                plate: s,
                state: "Hold",
                material:
                  s.alloy +
                  "-" +
                  s.temper +
                  " · " +
                  s.t +
                  "″ × " +
                  s.w +
                  "″ × " +
                  s.h +
                  "″ × " +
                  s.qty,
              },
              "Requirement saved · inspection hold",
            )
          }
        >
          Save requirement
        </button>
        {!j && (
          <p>
            Enter alloy, temper, positive dimensions and a whole quantity up to
            10,000.
          </p>
        )}
      </section>
      {!dirty && j && (
        <section>
          <small>NOXDROPS / SANDBOX</small>
          <p>
            Search the first 20 lots by alloy and thickness. Availability can
            change.
          </p>
          <Stock job={j} s={s} />
        </section>
      )}
      <section>
        <small>02 / NOXDROPS · SAMPLE LOTS</small>
        <h2>Backup stock</h2>
        <p>
          Exact blanks only. USD per piece plus one freight charge. Arrival,
          freight and report availability are assumptions. Confirm documents and
          the existing purchase order before sourcing.
        </p>
        {!dirty && j ? (
          drops.map((d) => {
            const reasons = blockers({ ...s, ...j }, d);
            return (
              <div className="lot" key={d.id}>
                <strong>
                  {d.id} · {d.alloy}-{d.temper} · {d.t} × {d.w} × {d.h}″ ·{" "}
                  {d.qty} available
                </strong>
                <div>
                  {d.compliance} / {d.origin || "Unverified"} · {d.spec} ·{" "}
                  {d.mtr ? "Report listed" : "Report missing"}
                </div>
                <div>
                  Arrives {date(d.eta)} · ${d.price} + ${d.freight} freight{" "}
                  {j.qty <= d.qty && (
                    <> · ${d.price * j.qty + d.freight} total</>
                  )}
                </div>
                <b className={reasons.length ? "warn" : "pass"}>
                  {reasons.length
                    ? "Doesn’t meet requirements — " +
                      reasons.join(", ").toLowerCase()
                    : "Candidate for review"}
                </b>
              </div>
            );
          })
        ) : (
          <p>Save the requirement to evaluate lots.</p>
        )}
      </section>
      <section>
        <small>03 / RECEIVING</small>
        <h2>{w.state === "Ready" ? "Kit released" : "Inspection sign-off"}</h2>
        {w.state !== "Ready" && (
          <>
            {checks.slice(0, s.mtr ? 4 : 3).map((c, i) => (
              <label key={c}>
                <input
                  type="checkbox"
                  checked={!!ticks[i]}
                  onChange={(e) => {
                    const next = ticks.slice();
                    next[i] = e.target.checked;
                    tick(next);
                  }}
                />{" "}
                {c}
              </label>
            ))}
            <p>
              {manual && "Verify against the original work order. "}Confirm
              physical receipt and completed inspection before release. A
              carrier update alone cannot clear a kit.
            </p>
            <button
              className="primary"
              disabled={(!manual && (!j || dirty)) || !cleared(ticks, s.mtr)}
              onClick={() =>
                save({ ...w, state: "Ready", eta: "" }, "Inspection complete")
              }
            >
              Release kit
            </button>{" "}
          </>
        )}
        <button
          disabled={w.state === "Hold"}
          onClick={() => save({ ...w, state: "Hold" }, "Inspection hold")}
        >
          Place on hold
        </button>
      </section>
    </>
  );
}
export function Materials({
  list,
  save,
  show,
  w,
  select,
}: Props & { w: Work; select: (id: string) => void }) {
  const lines = list
    .filter((x) => x.state !== "Ready")
    .flatMap((x) => line(x) ?? []);
  const [excluded, exclude] = useState<string[]>([]);
  const batch = lines.filter((j) => !excluded.includes(j.id));
  return (
    <>
      <h1>Materials</h1>
      <div className="sgrid">
        <div>
          <section>
            <label>
              Work order
              <select value={w.id} onChange={(e) => select(e.target.value)}>
                {list.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.id} · {x.name}
                  </option>
                ))}
              </select>
            </label>
            <strong>
              {w.machine} · {date(w.slot)} · {w.state}
            </strong>
            <p>
              {w.material} / {w.po || "No PO"}
            </p>
            <b className="warn">Receive by {date(move(w.slot, -w.qa))}</b> ·{" "}
            {w.qa} business {w.qa === 1 ? "day" : "days"} for inspection{" "}
            {w.eta && " · Expected arrival " + date(w.eta)}
          </section>
          <Plate key={JSON.stringify(w)} w={w} save={save} />
        </div>
        <div>
          <section>
            <small>ESTIMATES / OPEN REQUIREMENTS</small>
            <h2>Price a batch</h2>
            <p>
              Only saved plate requirements appear here. Select up to 30.
              Estimates exclude freight and compliance review. Check outstanding
              purchase orders first.
            </p>
            {lines.map((j) => (
              <label className="lot" key={j.id}>
                <input
                  type="checkbox"
                  checked={!excluded.includes(j.id)}
                  onChange={(e) =>
                    exclude(
                      e.target.checked
                        ? excluded.filter((x) => x !== j.id)
                        : [...excluded, j.id],
                    )
                  }
                />{" "}
                {j.id} · {j.qty} × {j.alloy}-{j.temper} · by {date(j.by)}
              </label>
            ))}
            {batch.length && batch.length <= 30 ? (
              <>
                <p>Sample line totals · USD</p>
                {batch.map((j) => (
                  <div key={j.id}>
                    {j.id} ·{" "}
                    {["6061", "7075"].includes(j.alloy)
                      ? "$" +
                        (
                          j.t *
                          j.w *
                          j.h *
                          j.qty *
                          (j.alloy === "6061" ? 0.72 : 1.4)
                        ).toFixed(2)
                      : "Manual pricing"}
                  </div>
                ))}
                <p>
                  Sample rates per cubic inch · 6061 $0.72 / 7075 $1.40. Sandbox
                  sends plate dimensions, alloy, temper, quantity and temporary
                  references.
                </p>
                <Supplier key={JSON.stringify(batch)} jobs={batch} />
              </>
            ) : (
              <p>Select 1–30 lines.</p>
            )}
          </section>
          <button onClick={() => show(w)}>View {w.id} on schedule</button>
        </div>
      </div>
    </>
  );
}
const updates: Record<Delivery["event"], [string, string]> = {
  "rfq.priced": [
    "Quote ready",
    "Review the price and expiration date before approving.",
  ],
  "rfq.pricing_failed": [
    "Automatic pricing failed",
    "Ask the supplier to price this request manually.",
  ],
  "rfq.needs_sales_quote": [
    "Sales team review needed",
    "Contact sales to finish the quote.",
  ],
  "rfq.fulfillment_updated": [
    "Delivery options changed",
    "Check freight charges and delivery dates before approving.",
  ],
  "rfq.status_changed": [
    "Quote status changed",
    "Check the latest quote before placing an order.",
  ],
  "order.status_changed": [
    "Shipment status changed",
    "Check the expected arrival date.",
  ],
};
const time = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  timeZone: "UTC",
  timeZoneName: "short",
});
export function Activity({ list, save, show }: Props) {
  const [log, record] = useState<(Delivery & { note: string })[]>([]);
  const [pending, wait] = useState(false);
  const [step, advance] = useState(0);
  const [kind, pick] = useState(0);
  const w = list.find(
    (x) =>
      x.id === "J41" &&
      x.po === samples[3].po &&
      x.material === samples[3].material &&
      x.name === samples[3].name &&
      x.state === "Inbound",
  );
  function refresh() {
    if (!w) return;
    const updated = trackingUpdate(w, {
      customer_po: "PO-410",
      tracking: { estimated_delivery: "2027-03-05" },
    });
    if (!updated) {
      wait(true);
      return;
    }
    save(updated, "Tracking refreshed · J41");
    wait(false);
    advance(2);
  }
  function receive(mode: string) {
    const old = mode === "old",
      rfq = mode === "quote";
    const d: Delivery = {
      id: rfq ? "q-" + log.length : old ? "evt-16" : "evt-17",
      at: rfq
        ? "2027-03-02T09:00Z"
        : old
          ? "2027-03-02T08:00Z"
          : "2027-03-02T10:00Z",
      event: rfq ? events[kind] : events[5],
      entity: rfq ? "RFQ-82" : "PO-410",
    };
    const status = classify(log, d);
    let note: string =
      status === "Duplicate"
        ? "Already received. The schedule stayed the same."
        : "An earlier update arrived late. We kept the newer arrival date.";
    if (status === "Accepted") {
      if (rfq) note = updates[d.event][1];
      else if (mode === "fail") {
        wait(true);
        note = "Tracking is unavailable. We kept the previous arrival date.";
      } else {
        refresh();
        note =
          "The shipment is on its way. Expected arrival moved from March 3 to March 5.";
      }
    }
    record([{ ...d, note }, ...log]);
  }
  return (
    <>
      <h1>Supplier activity</h1>
      <div className="sgrid">
        <div>
          <section>
            <small>SAMPLE SHIPMENT / PO-410</small>
            <h2>Protect the next shift</h2>
            <p>
              Starting replay clears this log and sets the sample J41 arrival to
              March 3. When the shipment leaves, we check tracking for a new
              arrival date.
            </p>
            {w ? (
              <>
                <div className="lot">
                  <strong>
                    {w.machine} / {w.id} · {w.name}
                  </strong>
                  <div className="milestones">
                    {[
                      ["Expected arrival", w.eta],
                      ["After inspection", transit(w.eta, w.qa)],
                      ["Booked shift", w.slot],
                    ].map(([label, day]) => (
                      <div key={label}>
                        <span>{label}</span>
                        <strong>{date(day)}</strong>
                      </div>
                    ))}
                  </div>
                  <p>
                    Allow {w.qa} business {w.qa === 1 ? "day" : "days"} for
                    inspection. Material needs to arrive by{" "}
                    {date(move(w.slot, -w.qa))}.
                  </p>
                  {pending && (
                    <p role="alert" className="warn">
                      Tracking unavailable. The dates above may change. Retry
                      before relying on this plan.
                    </p>
                  )}
                  <b className={issue(w) ? "warn" : "pass"}>
                    {pending
                      ? "Waiting for tracking"
                      : issue(w) || "On schedule"}
                  </b>
                  {issue(w) &&
                    exchanges(w, list).map((x) => (
                      <p key={x.id}>
                        Review swap with {x.id} · {x.name}
                      </p>
                    ))}
                </div>
                {!step ? (
                  <button
                    className="primary"
                    onClick={() => {
                      record([]);
                      save(
                        { ...w, eta: "2027-03-03" },
                        "Sample tracking started",
                      );
                      advance(1);
                    }}
                  >
                    Start replay
                  </button>
                ) : pending ? (
                  <button
                    className="primary"
                    onClick={() => {
                      refresh();
                      record([
                        {
                          ...log[0],
                          id: "retry",
                          note: "Tracking is back. Expected arrival moved from March 3 to March 5.",
                        },
                        ...log,
                      ]);
                    }}
                  >
                    Retry tracking
                  </button>
                ) : step === 1 ? (
                  <>
                    <button className="primary" onClick={() => receive("new")}>
                      Advance shipment
                    </button>
                    <button onClick={() => receive("fail")}>
                      Simulate tracking outage
                    </button>
                  </>
                ) : (
                  <>
                    <button onClick={() => receive("new")}>
                      Repeat shipment update
                    </button>
                    <button onClick={() => receive("old")}>
                      Send earlier update
                    </button>
                    <button onClick={() => advance(0)}>Restart scenario</button>
                  </>
                )}
                <button onClick={() => show(w)}>Review schedule</button>
              </>
            ) : (
              <p>
                Reset the workspace to restore the inbound sample J41 for
                replay.
              </p>
            )}
          </section>
          <section>
            <small>QUOTE REQUEST / RFQ-82</small>
            <label>
              Sample quote update
              <select
                value={kind}
                onChange={(e) => pick(Number(e.target.value))}
              >
                {events.slice(0, 5).map((v, i) => (
                  <option value={i} key={v}>
                    {updates[v][0]}
                  </option>
                ))}
              </select>
            </label>
            <button disabled={pending} onClick={() => receive("quote")}>
              Show quote update
            </button>
          </section>
        </div>
        <section>
          <small>SIMULATED ACTIVITY</small>
          <h2>Recent updates</h2>
          <p>
            Newest updates appear first. Refreshing clears this history and
            keeps your saved schedule.
          </p>
          {!log.length && (
            <p>
              Start the shipment replay or choose a sample quote update to see
              what changes.
            </p>
          )}
          <div role="status">
            {log.map((d, i) => (
              <div className="lot" key={log.length - i}>
                <strong>
                  {d.id === "retry" ? "Tracking restored" : updates[d.event][0]}
                </strong>
                <div>
                  {d.entity} ·{" "}
                  <time dateTime={d.at}>{time.format(new Date(d.at))}</time>
                </div>
                <p className="outcome">{d.note}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
