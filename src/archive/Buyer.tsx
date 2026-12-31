import { useRef, useState } from "react";
import { evaluate } from "./buy.ts";
import { jobs } from "../data/samples.ts";
import type { Job } from "../domain/models.ts";
import { date, transit } from "../domain/calendar.ts";
import "./buyer.css";
import { Shop } from "./Shop";
export function Buyer({
  shop,
  show,
}: {
  shop: boolean;
  show: (v: boolean) => void;
}) {
  const [swap, reschedule] = useState(false);
  const [req, set] = useState(jobs);
  const nextId = useRef(43);
  const [selectedRoute, selectRoute] = useState<string>();
  function editJobs(next: Job[]) {
    reschedule(false);
    set(next);
    selectRoute(undefined);
  }
  const [verified, verify] = useState(false),
    [split, allow] = useState(true);
  const [phase, go] = useState<"compare" | "draft" | "tracking" | "delay">(
    "compare",
  );
  const [quote, status] = useState<"ready" | "expired" | "waiting" | "updated">(
    "ready",
  );
  const locked = phase !== "compare";
  const tracking = phase === "tracking" || phase === "delay";
  const clock =
    quote === "ready" ? "09:00" : quote === "updated" ? "10:05" : "10:00";
  const { options, pick: recommendation } = evaluate(
    req,
    verified,
    Number(quote === "updated"),
    "2027-03-01T" + clock + ":00Z",
    split,
  );
  const pick =
    options.find(
      (route) => route.name === selectedRoute && !route.blocks.length,
    ) ?? recommendation;
  const active = quote === "ready" || quote === "updated";
  const arrivals = pick?.legs.map((l, i) =>
    transit(l.ship, l.days + (phase === "delay" && i === 0 ? 2 : 0)),
  );
  function reset() {
    editJobs(jobs);
    nextId.current = 43;
    verify(false);
    allow(true);
    go("compare");
    status("ready");
  }
  if (shop) {
    const inbound: Record<string, string> = {};
    if (tracking && pick && arrivals)
      pick.legs.forEach((leg, i) =>
        leg.lines.forEach((line) => (inbound[line.id] = arrivals[i])),
      );
    return (
      <Shop
        req={req}
        arrivals={inbound}
        source={() => show(false)}
        reset={reset}
        swap={swap}
        reschedule={reschedule}
      />
    );
  }
  return (
    <main className="buyer">
      <div className="bar">
        <small>BUYING DESK / MAR 1, 2027 · {clock} UTC</small>
        <button onClick={() => show(true)}>View production impact</button>
        <button onClick={reset}>Restart demo</button>
      </div>
      <h1>
        Material readiness<span>.</span>
      </h1>
      <p>
        Compare material and freight options against your shop’s receiving
        deadlines. <a href="#decision">View decision ↓</a>
      </p>
      <div className="desk">
        <div>
          <article>
            <small>01 / SHOP REQUIREMENTS</small>
            {req.map((j) => {
              const patch = (fields: Partial<Job>) =>
                editJobs(
                  req.map((job) =>
                    job.id === j.id ? { ...job, ...fields } : job,
                  ),
                );
              return (
                <div className="job" key={j.id}>
                  <h3>
                    {j.id} · {j.name || "New job"}
                  </h3>
                  <label>
                    Receive by{" "}
                    <input
                      aria-label={j.id + " receive by"}
                      disabled={locked}
                      type="date"
                      min="2027-03-01"
                      max="2027-03-31"
                      value={j.by}
                      onChange={(e) => patch({ by: e.target.value })}
                    />
                  </label>
                  <details className="job-editor">
                    <summary>Edit job details</summary>
                    <fieldset
                      disabled={locked}
                      aria-label={j.id + " specifications"}
                    >
                      {(["name", "alloy", "temper"] as const).map((field) => (
                        <label key={field}>
                          {
                            {
                              name: "Job name",
                              alloy: "Alloy",
                              temper: "Temper",
                            }[field]
                          }
                          <input
                            value={j[field]}
                            onChange={(e) => patch({ [field]: e.target.value })}
                          />
                        </label>
                      ))}
                      {(["t", "w", "h", "qty"] as const).map((field) => (
                        <label key={field}>
                          {
                            {
                              t: "Thickness (in)",
                              w: "Width (in)",
                              h: "Length (in)",
                              qty: "Quantity",
                            }[field]
                          }
                          <input
                            type="number"
                            min={field === "qty" ? 1 : 0.001}
                            step={field === "qty" ? 1 : "any"}
                            value={j[field] || ""}
                            onChange={(e) =>
                              patch({ [field]: Number(e.target.value) })
                            }
                          />
                        </label>
                      ))}
                      <label>
                        <input
                          type="checkbox"
                          checked={j.mtr}
                          onChange={(e) => patch({ mtr: e.target.checked })}
                        />{" "}
                        Mill report required
                      </label>
                      <button
                        onClick={() =>
                          editJobs(req.filter((job) => job.id !== j.id))
                        }
                      >
                        Remove {j.id}
                      </button>
                    </fieldset>
                  </details>
                  <p>
                    {j.alloy}-{j.temper} · {j.qty} × {j.t}″ thick · {j.w}″ ×{" "}
                    {j.h}″
                  </p>
                </div>
              );
            })}
            <div className="actions">
              <button
                disabled={locked}
                onClick={() =>
                  editJobs([
                    ...req,
                    {
                      ...jobs[0],
                      id: "J" + nextId.current++,
                      name: "",
                      qty: 0,
                      by: "",
                    },
                  ])
                }
              >
                Add shop requirement
              </button>
            </div>
            <label>
              <input
                disabled={locked}
                type="checkbox"
                checked={split}
                onChange={() => {
                  allow(!split);
                  selectRoute(undefined);
                }}
              />{" "}
              Allow two shipments
            </label>
          </article>
          <article>
            <small>02 / DROP DOCUMENTS</small>
            <h3>D17 · Fixture base</h3>
            <p>
              6061-T651 · 1″ × 12″ × 18″ · Heat H-204.{" "}
              {verified
                ? "Simulated report M-17 matches heat H-204. Quality review passed."
                : "The shop needs the mill test report matched to the heat before approval."}
            </p>
            <button
              disabled={locked}
              onClick={() => {
                verify(!verified);
                selectRoute(undefined);
              }}
            >
              {verified ? "Withdraw verification" : "Simulate verified report"}
            </button>
          </article>
          <p>
            Local simulation only. No live inventory, purchases or messages.
            Restarting clears this session.
          </p>
        </div>
        <div>
          <article className="decision" id="decision" aria-live="polite">
            <small>
              {tracking
                ? "TRACKING / SIMULATED"
                : phase === "draft"
                  ? "PURCHASE DRAFT / UNSENT"
                  : "BUYER DECISION"}
            </small>
            <h2>
              {quote === "waiting"
                ? "Waiting for cut pricing"
                : quote === "expired"
                  ? "Quote window closed"
                  : !pick
                    ? "Hold for review"
                    : tracking
                      ? phase === "delay"
                        ? "PO-410 · +2 weekdays"
                        : "PO received · awaiting dispatch"
                      : pick.name + " · $" + pick.cost}
            </h2>
            {!active ? (
              <p>
                {quote === "expired"
                  ? "Pricing expired at 10:00 UTC. Recheck the options before drafting."
                  : "Cut pricing is pending. Wait for the pricing response before reviewing a complete plan."}
              </p>
            ) : !pick ? (
              <p>
                No eligible plan covers all requirements. Check job details,
                dates, documents and shipment policy.
              </p>
            ) : (
              <>
                {!tracking && (
                  <p>
                    {pick === recommendation
                      ? "Lowest landed cost among eligible options."
                      : "Manually selected. This option meets the shop’s requirements."}
                  </p>
                )}
                {locked &&
                  pick.legs.map((l, i) => (
                    <div key={l.quote_id} className="leg">
                      <b>
                        {tracking ? "PO-" + (410 + i) : "Draft " + (i + 1)} ·{" "}
                        {l.quote_id} / {l.option_id} · ${l.material + l.freight}
                      </b>
                      <p>
                        {l.lines.map((x) => x.id).join(" + ")} · Ships{" "}
                        {date(l.ship)} → ETA {date(arrivals![i])}
                      </p>
                      {l.lines.map((line) => {
                        const job = req.find((j) => j.id === line.id)!;
                        return (
                          <p
                            key={line.id}
                            className={arrivals![i] > job.by ? "late" : "ok"}
                          >
                            {job.id} ·{" "}
                            {arrivals![i] > job.by
                              ? "At risk — alert scheduling and confirm alternate stock"
                              : "Within deadline"}{" "}
                            · due {date(job.by)}
                          </p>
                        );
                      })}
                    </div>
                  ))}
                {!tracking && (
                  <p>
                    Valid until {quote === "updated" ? "12:00" : "10:00"} UTC ·{" "}
                    {pick.legs.length}{" "}
                    {pick.legs.length === 1 ? "shipment" : "shipments"} · USD
                  </p>
                )}
              </>
            )}
            {quote === "updated" && !tracking && (
              <p>
                Repriced at 10:05 UTC. Review the current landed costs before
                drafting.
              </p>
            )}
            <div className="actions">
              {phase === "compare" && pick && (
                <button className="primary" onClick={() => go("draft")}>
                  Review purchase draft →
                </button>
              )}
              {phase === "draft" && (
                <>
                  <button className="primary" onClick={() => go("tracking")}>
                    Simulate PO receipt
                  </button>
                  <button onClick={() => go("compare")}>
                    Edit requirements
                  </button>
                </>
              )}
              {!tracking && quote === "ready" && (
                <button
                  onClick={() => {
                    selectRoute(undefined);
                    status("expired");
                    go("compare");
                  }}
                >
                  Advance to expiry
                </button>
              )}
              {quote === "expired" && (
                <button className="primary" onClick={() => status("waiting")}>
                  Refresh quotes
                </button>
              )}
              {quote === "waiting" && (
                <button className="primary" onClick={() => status("updated")}>
                  Simulate pricing response
                </button>
              )}
              {phase === "tracking" && (
                <button onClick={() => go("delay")}>
                  Simulate PO-410 delay
                </button>
              )}
              {phase === "delay" && (
                <button onClick={reset}>Start new review</button>
              )}
            </div>
          </article>
          {active && !tracking && (
            <article>
              <small>FULFILLMENT OPTIONS</small>
              <p>Choose one complete plan. A plan can include two shipments.</p>
              {options.map((r) => (
                <div key={r.name} className="route">
                  <div className="bar">
                    <h3>
                      {r.name} · ${r.cost}
                    </h3>
                    <span className={r.blocks.length ? "late" : "ok"}>
                      {r.blocks.join(" / ") ||
                        (r === recommendation ? "Recommended" : "Eligible")}
                    </span>
                  </div>
                  <label className="route-choice">
                    <input
                      type="radio"
                      name="fulfillment-option"
                      checked={r === pick}
                      disabled={locked || !!r.blocks.length}
                      onChange={() => selectRoute(r.name)}
                    />
                    {r === pick ? "Selected" : "Select " + r.name}
                  </label>
                  {r.legs.map((l) => (
                    <div key={l.quote_id} className="shipment">
                      <b>{l.lines.map((x) => x.id).join(" + ")}</b>
                      <span>
                        Ship {date(l.ship)} → ETA{" "}
                        {date(transit(l.ship, l.days))}
                      </span>
                      <span>
                        ${l.material} + ${l.freight} freight
                      </span>
                    </div>
                  ))}
                </div>
              ))}
              <p>
                Modeled landed cost = material + freight before tax. Ship dates
                are simulated commitments. Arrival estimates count weekdays
                only, with no holidays or inspection buffer.
              </p>
            </article>
          )}
          {tracking && (
            <article>
              <small>RECEIVING CHECK</small>
              <h3>Keep jobs on hold until receipt</h3>
              <p>
                Match heat numbers to mill reports, inspect dimensions and
                confirm quantities before releasing material. A shipment
                estimate cannot clear inspection.
              </p>
            </article>
          )}
        </div>
      </div>
    </main>
  );
}
