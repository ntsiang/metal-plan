import { Decision } from "./Decision.tsx";
import { assess } from "../domain/decisions.ts";
import type { ReactNode } from "react";
import { Modal } from "./Modal.tsx";
import { date, move } from "../domain/calendar.ts";
import { useState } from "react";
import { requirement } from "../data/samples.ts";
import type { Work, Spec } from "../domain/models.ts";
import { drops } from "../data/drops.ts";

import { checks, cleared, plateRequest } from "../domain/supply.ts";
import "./supply.css";
type Props = {
  list: Work[];
  swap: (partner: Work) => void;
  save: (w: Work, msg: string) => void;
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
function Plate({ w, save, list, swap }: Props & { w: Work }) {
  const original = requirement(w);
  const [s, set] = useState(original ?? empty);
  const [ticks, tick] = useState<boolean[]>([]);
  const manual = !original && JSON.stringify(s) === JSON.stringify(empty);
  const dirty = JSON.stringify(original) !== JSON.stringify(s);
  const request = plateRequest(w, s);
  const [choice, choose] = useState("");
  const matches = request ? drops.map((d) => assess(w, s, d, list)) : [];
  const option = matches.find((x) => x.d.id === choice);
  const selected = drops.find((d) => d.id === w.backup);
  const alternatives = matches.filter((x) => x.d.id !== w.backup);
  const eligible = alternatives
    .filter((x) => !x.reasons.length)
    .sort((a, b) => a.d.price - b.d.price);
  const rejected = alternatives.filter((x) => x.reasons.length);

  return (
    <>
      {option && (
        <Decision
          w={w}
          option={option}
          qty={s.qty}
          save={save}
          swap={swap}
          close={() => choose("")}
        />
      )}
      <div>
        <section>
          <small>SHOP WORK ORDER · {w.id}</small>
          <h2>{w.name}</h2>
          <p>
            Scheduled on {w.machine} for {date(w.slot)} · {w.state}
          </p>
          <div
            className="supply-plan"
            role="region"
            aria-label="Current supply plan"
          >
            <small>
              {w.state === "Ready"
                ? "INSPECTED MATERIAL"
                : w.state === "Hold"
                  ? "ON HOLD"
                  : "USED FOR SCHEDULING"}
            </small>
            {w.backup ? (
              <>
                <strong>
                  Selected backup · {w.backup}
                  {selected &&
                    original &&
                    " · $" +
                      (selected.price * original.qty + selected.freight) +
                      " total"}
                </strong>
                <p>
                  Simulated replacement
                  {w.po ? ". Original order " + w.po + " remains open." : "."}
                </p>
              </>
            ) : (
              <>
                <strong>
                  {w.po ? "Original order · " + w.po : "No purchase order"}
                </strong>
                {w.state !== "Ready" && <p>No backup selected.</p>}
              </>
            )}
            {w.state === "Inbound" && (
              <b className={w.eta > move(w.slot, -w.qa) ? "warn" : "pass"}>
                Expected {date(w.eta)} ·{" "}
                {w.eta > move(w.slot, -w.qa) ? "Too late" : "On time"}
              </b>
            )}
          </div>
          {w.review && (
            <div>
              Follow-up · {w.review}
              <button
                onClick={() =>
                  save({ ...w, review: undefined }, "Flag cleared")
                }
              >
                Clear flag
              </button>
            </div>
          )}
          {original ? (
            <>
              <strong>
                {original.qty} × {original.alloy}-{original.temper} plate
              </strong>
              <p>
                {original.t} × {original.w} × {original.h}″ ·{" "}
                {[
                  original.spec,
                  original.compliance,
                  original.origin,
                  original.mtr ? "Mill report required" : "",
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            </>
          ) : (
            <p>{w.material}</p>
          )}
          {w.state !== "Ready" && (
            <div className="lot">
              <strong>Material needed by {date(move(w.slot, -w.qa))}</strong>
              <p>
                {w.qa} business {w.qa === 1 ? "day" : "days"} reserved for
                inspection
              </p>
            </div>
          )}
        </section>
        <details className="material-options" open={!original}>
          <summary>
            {original ? "Edit plate requirement" : "Add plate requirement"} ·
            inches
          </summary>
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
            clears any backup, arrival estimate and follow-up flag and puts the
            kit on hold for review.
          </p>
          <button
            disabled={!dirty || !request}
            onClick={() => {
              if (
                !window.confirm(
                  "Confirm the approved requirements? This clears the supply estimate and puts the job on inspection hold.",
                )
              )
                return;
              save(
                {
                  ...w,
                  plate: s,
                  backup: undefined,
                  review: undefined,
                  eta: "",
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
              );
            }}
          >
            Save requirement
          </button>
          {!request && (
            <p>
              Enter alloy, temper, positive dimensions and a whole quantity up
              to 10,000.
            </p>
          )}
        </details>
        <details className="material-options">
          <summary>
            {w.state === "Ready" ? "Kit released" : "Receiving and inspection"}
          </summary>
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
                disabled={
                  (!manual && (!request || dirty)) || !cleared(ticks, s.mtr)
                }
                onClick={() =>
                  save(
                    { ...w, state: "Ready", eta: "", review: undefined },
                    "Inspection complete",
                  )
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
        </details>
      </div>
      <section className="backups">
        <small>Nox API · Simulated</small>
        <h2>
          {w.backup ? "Other NoxDrops options" : "Backup options from NoxDrops"}
        </h2>
        {w.state === "Ready" ? (
          <p>Inspection complete. No backup needed.</p>
        ) : dirty || !request ? (
          <p>Save the plate requirement to compare available stock.</p>
        ) : (
          <>
            <p>
              Metal Plan checks leftover plates against {w.id}’s requirements
              and the {date(request.by)} receiving deadline.
            </p>
            <p>
              Stock and unit prices come from sample Nox API data. Freight,
              arrival dates and mill report availability are demo assumptions.
            </p>
            {!eligible.length && (
              <strong className="warn">
                {w.backup
                  ? "No other lot meets every requirement."
                  : "No lot meets every requirement."}
              </strong>
            )}
            {eligible.map(({ d, backup }) => (
              <div className="lot" key={d.id}>
                <b>Meets requirements · Not selected</b>
                <h2>
                  {d.id} · ${d.price * request.qty + d.freight} total
                </h2>
                <strong>Estimated arrival {date(d.eta)}</strong> · {request.qty}{" "}
                × ${d.price} + ${d.freight} freight
                <p>
                  {d.alloy}-{d.temper} · {d.t} × {d.w} × {d.h}″ · {d.qty}{" "}
                  available
                  <br />
                  {d.compliance} · {d.origin || "Origin unverified"} · {d.spec}{" "}
                  · {d.mtr ? "Mill report expected" : "No report"}
                </p>
                {backup ? (
                  <button className="primary" onClick={() => choose(d.id)}>
                    Select backup · {d.id}
                  </button>
                ) : !w.backup ? (
                  <p>Resolve the missed production deadline first.</p>
                ) : null}
              </div>
            ))}
            {eligible.length > 0 && (
              <p>
                Check the existing order and confirm the mill report if required
                before buying. No order is placed here.
              </p>
            )}
            {rejected.length > 0 && (
              <>
                <strong>Why other drops don’t qualify</strong>
                {rejected.map(({ d, reasons }) => (
                  <div className="lot" key={d.id}>
                    <strong>{d.id}</strong> ·{" "}
                    {d.qty < request.qty
                      ? d.qty + " available"
                      : "$" +
                        (request.qty * d.price + d.freight) +
                        " total"}{" "}
                    · Estimated arrival {date(d.eta)}
                    <div className="warn">
                      Fails these checks: {reasons.join(" · ")}
                    </div>
                    <button onClick={() => choose(d.id)}>
                      Review exception · {d.id}
                    </button>
                  </div>
                ))}
              </>
            )}
          </>
        )}
      </section>
    </>
  );
}
export function Materials({
  list,
  save,
  w,
  select,
  swap,
  undo,
}: Props & { w: Work; undo: ReactNode; select: (job: Work) => void }) {
  const [choosing, choose] = useState(false);
  return (
    <>
      <div className="lineup">
        <h1>Materials</h1>
        <div className="tools">
          {undo}
          <button aria-haspopup="dialog" onClick={() => choose(true)}>
            Change work order · {w.id}
          </button>
        </div>
      </div>
      {choosing && (
        <Modal name="Choose work order" close={() => choose(false)}>
          <div className="order-list">
            {list.map((job) => (
              <button
                key={job.id}
                aria-current={job.id === w.id ? "true" : undefined}
                onClick={() => {
                  select(job);
                  choose(false);
                }}
              >
                {job.id} · {job.name}
                {job.id === w.id && <span>Selected</span>}
              </button>
            ))}
          </div>
        </Modal>
      )}
      <div className="sgrid">
        <Plate
          key={JSON.stringify(w)}
          w={w}
          list={list}
          swap={swap}
          save={save}
        />
      </div>
    </>
  );
}
