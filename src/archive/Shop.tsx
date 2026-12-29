import { useState } from "react";
import { date, transit, type Job } from "../buy.ts";
import { Supplier } from "../Supplier";
import "./shop.css";
export function Shop({
  req,
  arrivals,
  source,
  reset,
  swap,
  reschedule,
}: {
  req: Job[];
  arrivals: Record<string, string>;
  source: () => void;
  reset: () => void;
  swap: boolean;
  reschedule: (v: boolean) => void;
}) {
  const rows = [
    {
      id: "J40",
      name: "Spindle bracket",
      alloy: "6061",
      temper: "T651",
      t: 1,
      w: 5,
      h: 8,
      qty: 2,
      by: "2027-03-01",
      mtr: true,
    },
    ...req,
    {
      id: "B12",
      name: "Fixture spacers",
      alloy: "6061",
      temper: "T651",
      t: 1,
      w: 4,
      h: 4,
      qty: 8,
      by: "2027-03-09",
      mtr: true,
    },
  ];
  const [selected, select] = useState(req[0]?.id ?? "J40");
  const current = rows.find((j) => j.id === selected) ?? rows[0];
  const status = (j: Job) =>
    ["J40", "B12"].includes(j.id)
      ? "Ready"
      : !arrivals[j.id]
        ? "Short"
        : arrivals[j.id] > j.by
          ? "At risk"
          : "Inbound";
  const valid = (s: string) => /^2027-03-\d\d$/.test(s);
  const label = (s: string) => (valid(s) ? date(s) : "Check date");
  const blocked = rows.filter((j) => ["Short", "At risk"].includes(status(j)));
  const machine = (j: Job) =>
    j.id === "J40"
      ? "CNC 01"
      : j.id === "J42"
        ? "CNC 03"
        : ["J41", "B12"].includes(j.id)
          ? "CNC 02"
          : "Unassigned";
  const ready = status(current) === "Ready";
  const start = (j: Job) =>
    j.id === "B12"
      ? swap
        ? "Fri, Mar 5"
        : "Wed, Mar 10"
      : j.id === "J41" && swap
        ? "Mon, Mar 8"
        : valid(j.by)
          ? date(transit(j.by, 1))
          : "—";
  const canSwap =
    req.some((j) => j.id === "J41" && j.by === "2027-03-04") &&
    blocked.some((j) => j.id === "J41");
  return (
    <main className="shop">
      <div className="bar">
        <small>APEX PRECISION / MAR 01, 2027</small>
        <button onClick={reset}>Reset shop</button>
      </div>
      <h1>
        Production board<span>.</span>
      </h1>
      <p>
        Morning review · {blocked.length} jobs need attention ·{" "}
        {rows.filter((j) => status(j) === "Ready").length} kits ready ·{" "}
        {Object.keys(arrivals).length} inbound
      </p>
      <div className="shopgrid">
        <div>
          <article>
            <small>01 / MACHINE QUEUE</small>
            <p>Select a job to inspect its material and receiving deadline.</p>
            {rows.map((j) => (
              <button
                key={j.id}
                className="work"
                aria-pressed={current.id === j.id}
                onClick={() => select(j.id)}
              >
                <span>{machine(j)}</span>
                <b>
                  {j.id} · {j.name || "Unnamed job"}
                </b>
                <span>Start {start(j)}</span>
                <strong data-state={status(j)}>{status(j)}</strong>
              </button>
            ))}
            <p>
              Start dates assume one weekday after receiving. Inbound material
              still needs inspection.
            </p>
          </article>
          <article>
            <small>02 / SCHEDULING EXCEPTION</small>
            {canSwap ? (
              <>
                <h3>
                  {swap
                    ? "Spacers proposed for Friday"
                    : "Protect Friday’s CNC 02 slot"}
                </h3>
                <p>
                  B12 has a complete kit and uses the same machine. Move it
                  forward and propose J41 for Monday, March 8. Confirm tooling,
                  capacity and the customer deadline before changing the
                  schedule.
                </p>
                <button onClick={() => reschedule(!swap)}>
                  {swap ? "Undo proposal" : "Preview job swap"}
                </button>
              </>
            ) : (
              <p>
                Review incoming material against the original deadlines. No
                predefined swap applies.
              </p>
            )}
          </article>
        </div>
        <div>
          <article>
            <small>{current.id} / MATERIAL CHECK</small>
            <h3>{current.name}</h3>
            <p>
              {current.alloy}-{current.temper} · {current.t}″ × {current.w}″ ×{" "}
              {current.h}″<br />
              Required {current.qty} · On hand {ready ? current.qty : 0} ·{" "}
              {current.mtr ? "Mill report required" : "No report requested"}
            </p>
            <p>
              Receive by {label(current.by)}{" "}
              {arrivals[current.id] && " · ETA " + date(arrivals[current.id])}
            </p>
            {ready ? (
              <p>Kit reserved and inspected.</p>
            ) : (
              <>
                <button className="source" onClick={source}>
                  {arrivals[current.id]
                    ? "Review simulated deliveries"
                    : "Source from Nox →"}
                </button>
                <p>Buying desk · {req.length} open lines · simulated pricing</p>
              </>
            )}
          </article>
          {!Object.keys(arrivals).length && <Supplier jobs={req} />}
        </div>
      </div>
      <p>Fictional shop · Schedule previews only · No machine control</p>
    </main>
  );
}
