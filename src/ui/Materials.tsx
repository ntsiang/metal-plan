import { useState, useRef, useLayoutEffect } from "react";
import { date, move } from "../domain/calendar.ts";
import type { Work } from "../domain/models.ts";
import { offers, order } from "../domain/purchasing.ts";
import { requirement } from "../data/samples.ts";
import { Modal } from "./Modal.tsx";
import "./supply.css";

function status(w: Work, rows: Work[]) {
  if (!w.pending)
    return w.state === "Ready"
      ? "Inspected"
      : w.state === "Hold"
        ? "On hold"
        : "Expected " + date(w.eta);
  const n = offers(w, rows).length;
  return n
    ? n + (n === 1 ? " option" : " options")
    : w.quoted
      ? "Awaiting pricing"
      : "Quote required";
}
function Details({ job }: { job: Work }) {
  const p = requirement(job);
  return (
    <>
      <small>
        {job.id} · {job.machine}
      </small>
      <h2>{job.name}</h2>
      <strong>
        {p ? p.qty + " × " + p.alloy + "-" + p.temper + " plate" : job.material}
      </strong>
      {p && (
        <p>
          {p.t} × {p.w} × {p.h} in · {p.spec} · {p.origin} {p.compliance}{" "}
          {p.mtr && "· Mill report required"}
        </p>
      )}
      <p>
        Receive by {date(move(job.slot, -job.qa))} · {job.qa} inspection{" "}
        {job.qa === 1 ? "day" : "days"}
        <br />
        Machine booked for {date(job.slot)}
      </p>
    </>
  );
}
function CurrentOrder({ job }: { job: Work }) {
  return (
    <section>
      <small>Purchase order · Read only</small>
      <h2>{job.po}</h2>
      <strong>{status(job, [])}</strong>
      {job.source && (
        <p>
          Simulated purchase · {job.source} · ${job.total} including freight
        </p>
      )}
      <div className="lot">
        <Details job={job} />
      </div>
    </section>
  );
}
function Sourcing({
  job,
  rows,
  save,
}: {
  job: Work;
  rows: Work[];
  save: (w: Work) => void;
}) {
  const [choice, choose] = useState("");
  const options = offers(job, rows);
  const selected = options.find((x) => x.source === choice);
  return (
    <section>
      <Details job={job} />
      <div className="lot">
        <small>Nox API · Simulated</small>
        <h2>Purchase options</h2>
        <p>
          Only full quantities that meet the specification and receiving
          deadline appear here. Prices and delivery dates are examples.
        </p>
        {options.map((o) => (
          <div className="lot" key={o.source}>
            <strong>
              {o.source === "Cut to size"
                ? "Cut to size"
                : "NoxDrops · " + o.source}{" "}
              · ${o.total} total
            </strong>
            <p>
              Expected {date(o.eta)} · {job.plate?.qty} × ${o.unit} + $
              {o.freight} freight
            </p>
            <button onClick={() => choose(o.source)}>Review {o.source}</button>
          </div>
        ))}
        {!options.length &&
          (job.quoted ? (
            <p role="status">
              Awaiting pricing. No purchase can be made until a qualifying offer
              is available.
            </p>
          ) : (
            <>
              <p>
                No matching drop covers the full job. Request cut-to-size
                pricing.
              </p>
              <button onClick={() => save({ ...job, quoted: true })}>
                Simulate quote request
              </button>
            </>
          ))}
      </div>
      {selected && (
        <Modal name="Review purchase" close={() => choose("")}>
          <Details job={job} />
          <p>
            {selected.source} · ${selected.total} including freight · Expected{" "}
            {date(selected.eta)}
          </p>
          <p>
            This creates a local purchase order and adds the job to Production.
            Nothing is sent to Nox.
          </p>
          <div className="tools">
            <button onClick={() => choose("")}>Cancel</button>
            <button
              className="primary"
              onClick={() => save(order(rows, job.id, choice))}
            >
              Simulate purchase
            </button>
          </div>
        </Modal>
      )}
    </section>
  );
}
export function Materials({
  rows,
  initial,
  requestId,
  save,
  create,
}: {
  rows: Work[];
  initial?: string;
  requestId?: string;
  save: (w: Work) => void;
  create: () => void;
}) {
  const [current, setCurrent] = useState(!!initial);
  const [id, pick] = useState(initial ?? requestId);
  const jobs = rows
    .filter((x) => (current ? !!x.po : x.pending))
    .sort((a, b) => a.slot.localeCompare(b.slot));
  const job = jobs.find((x) => x.id === id) ?? jobs[0];
  const selected = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    const el = selected.current;
    const list = el?.parentElement;
    if (!el || !list) return;
    const item = el.getBoundingClientRect(),
      bounds = list.getBoundingClientRect();
    if (item.top < bounds.top || item.bottom > bounds.bottom)
      list.scrollTop +=
        item.top - bounds.top - (bounds.height - item.height) / 2;
  }, [job?.id, current, jobs.length]);
  return (
    <main>
      <div className="lineup">
        <h1>Materials</h1>
        {!current && (
          <button className="primary" onClick={create}>
            New material request
          </button>
        )}
      </div>
      <nav className="snav" aria-label="Purchasing">
        <button
          aria-current={!current ? "page" : undefined}
          onClick={() => {
            setCurrent(false);
            pick(undefined);
          }}
        >
          Needs ordering
        </button>
        <button
          aria-current={current ? "page" : undefined}
          onClick={() => {
            setCurrent(true);
            pick(undefined);
          }}
        >
          Current orders
        </button>
      </nav>
      {job ? (
        <div className="sgrid">
          <section>
            <small>
              {current ? "Current orders · Read only" : "Unordered jobs"} ·{" "}
              {jobs.length}
            </small>
            <div className="order-list">
              {jobs.map((x) => (
                <button
                  key={x.id}
                  ref={job === x ? selected : undefined}
                  aria-current={job === x ? "true" : undefined}
                  onClick={() => {
                    pick(x.id);
                    if (innerWidth <= 800)
                      requestAnimationFrame(() =>
                        document
                          .querySelector(".sgrid section:last-child")
                          ?.scrollIntoView({ block: "start" }),
                      );
                  }}
                >
                  <strong>
                    {x.id} · {x.name}
                  </strong>
                  <span>
                    {current ? x.po : "Need by " + date(move(x.slot, -x.qa))} ·{" "}
                    {status(x, rows)}
                  </span>
                </button>
              ))}
            </div>
          </section>
          {current ? (
            <CurrentOrder job={job} />
          ) : (
            <Sourcing
              key={job.id}
              job={job}
              rows={rows}
              save={(w) => {
                save(w);
                pick(w.id);
                setCurrent(!!w.po);
              }}
            />
          )}
        </div>
      ) : (
        <p>
          {current
            ? "No purchase orders yet."
            : "All requests have been ordered."}
        </p>
      )}
    </main>
  );
}
