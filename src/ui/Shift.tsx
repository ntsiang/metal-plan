import { Inspection } from "./Inspection.tsx";
import { Materials } from "./Materials.tsx";
import { useState } from "react";
import {
  Plus,
  ChevronLeft,
  ChevronRight,
  Search,
  Download,
  RotateCcw,
  Undo2,
  ArrowLeftRight,
  TriangleAlert,
  CheckCircle2,
  Truck,
  CalendarDays,
  ClipboardList,
  Pencil,
  Factory,
} from "lucide-react";
import type { Work } from "../domain/models.ts";
import { issue, exchange, exchanges, csv } from "../domain/board.ts";
import { date, transit, move, workday } from "../domain/calendar.ts";
import { samples, start, requests } from "../data/samples.ts";
import { openWorkspace } from "../data/workspace.ts";
import { Modal } from "./Modal.tsx";
import { WorkOrderEditor } from "./WorkOrderEditor.tsx";
import "./shift.css";

function badge(w: Work) {
  const risk = issue(w);
  return (
    <span
      className={
        "signal " + (risk ? "red" : w.state === "Ready" ? "mint" : "blue")
      }
    >
      {risk ? (
        <TriangleAlert />
      ) : w.state === "Ready" ? (
        <CheckCircle2 />
      ) : (
        <Truck />
      )}
      {risk || w.state}
    </span>
  );
}
function download(rows: Work[]) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([csv(rows)], { type: "text/csv;charset=utf-8" }),
  );
  a.download = "metal-plan-work-orders.csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
export function Shift() {
  const [view, viewAs] = useState<"Production" | "Materials">("Production");
  const [{ initial, save }] = useState(openWorkspace);
  const [conflict, setConflict] = useState(false);
  const [rows, set] = useState(initial ?? [...samples, ...requests]);
  const list = rows.filter((x) => !x.pending);
  const [newRequest, setRequest] = useState<string>();
  const [currentOrder, showOrder] = useState<string>();
  const [saved, store] = useState(initial !== null);
  const [undo, history] = useState<Work[][]>([]);
  const [selected, pick] = useState<string | undefined>(
    () => list.find(issue)?.id ?? list[0]?.id,
  );
  const [day, go] = useState(
    () => list.find((w) => w.id === selected)?.slot ?? start,
  );
  const [filter, narrow] = useState(false),
    [query, search] = useState("");
  const [message, notify] = useState("");
  const [edit, open] = useState<Work>(),
    [reset, ask] = useState(false),
    [preview, show] = useState<Work>();
  const dates = [day, move(day, 1), move(day, 2)];
  const matches = list
    .filter(
      (w) =>
        (!filter || issue(w)) &&
        [w.name, w.id, w.po, w.machine, w.material]
          .join(" ")
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
    )
    .sort((a, b) => a.slot.localeCompare(b.slot));
  const visible = matches.filter((w) => dates.includes(w.slot));
  const machines = [
    ...new Set((query || filter ? visible : list).map((w) => w.machine)),
  ].sort();
  const active =
    visible.find((w) => w.id === selected) ?? visible.find(issue) ?? visible[0];
  const candidates = active ? exchanges(active, list) : [];
  const risk = list.filter(issue).sort((a, b) => a.slot.localeCompare(b.slot));
  function focus(w?: Work) {
    search("");
    narrow(false);
    pick(w?.id);
    go(w?.slot ?? start);
  }
  function commit(
    next: Work[],
    w: Work | undefined,
    msg: string,
    back = false,
  ) {
    const result = save(next);
    if (result === "conflict") {
      setConflict(true);
      return;
    }
    history(back ? undo.slice(0, -1) : [...undo.slice(-9), rows]);
    set(next);
    if (!w?.pending) focus(w);
    open(undefined);
    show(undefined);
    ask(false);
    notify(msg);
    store(result);
  }
  if (conflict)
    return (
      <div className="ops">
        <main>
          <section role="alert">
            <h1>Schedule changed in another tab</h1>
            <p>
              Your last action was not saved. Reload to review the latest orders
              before trying again.
            </p>
            <button onClick={() => window.location.reload()}>
              Reload latest schedule
            </button>
          </section>
        </main>
      </div>
    );
  const undoButton = (
    <button
      disabled={!undo.length}
      onClick={() => {
        const before = undo.at(-1)!;
        const scheduled = before.filter((x) => !x.pending);
        commit(
          before,
          scheduled.find((x) => x.id === selected) ??
            scheduled.find(issue) ??
            scheduled[0],
          "Last change undone",
          true,
        );
      }}
    >
      <Undo2 />
      Undo
    </button>
  );
  function update(w: Work, msg: string) {
    commit(
      rows.map((x) => (x.id === w.id ? w : x)),
      w,
      msg,
    );
  }
  function create(slot = day, machine = machines[0] ?? "CNC 01") {
    open({
      id: "",
      name: "",
      machine,
      slot,
      due: slot,
      po: "",
      material: "",
      eta: slot,
      qa: 1,
      state: "Inbound",
    });
  }
  function choose(w: Work) {
    pick(w.id);
    notify("");
    if (innerWidth < 950)
      document.getElementById("inspector")?.scrollIntoView({ block: "start" });
  }
  return (
    <div className="ops">
      <header>
        <strong>
          <i />
          METAL PLAN
        </strong>
        <div className="tools">
          <span>
            {saved ? "Local workspace" : "Storage unavailable · unsaved"}
          </span>
          <button onClick={() => ask(true)}>
            <RotateCcw />
            Reset
          </button>
        </div>
      </header>
      <nav className="snav" aria-label="Workspace">
        {(["Production", "Materials"] as const).map((v) => (
          <button
            key={v}
            aria-current={view === v ? "page" : undefined}
            onClick={() => {
              setRequest(undefined);
              showOrder(undefined);
              viewAs(v);
            }}
          >
            {v}
          </button>
        ))}
      </nav>
      <details className="codekey">
        <summary>Code key</summary>
        <p>
          <b>J41</b> = Job 41 · <b>PO-410</b> = Purchase order 410 ·{" "}
          <b>CNC 02</b> = Machine 2 · <b>J12</b> = Job 12 · <b>D-204</b> = Drop
          204
        </p>
      </details>
      {view === "Materials" && (
        <Materials
          key={currentOrder ?? newRequest}
          initial={currentOrder}
          requestId={newRequest}
          rows={rows}
          create={() =>
            open({
              id: "",
              machine: "CNC 01",
              name: "",
              slot: "2027-03-11",
              due: "2027-03-11",
              po: "",
              pending: true,
              material: "",
              state: "Hold",
              qa: 1,
              eta: "",
            })
          }
          save={(w) => {
            update(
              w,
              w.pending ? "Quote requested" : w.po + " · Simulated purchase",
            );
            if (!w.pending) history([]);
          }}
        />
      )}
      {view === "Production" && (
        <main>
          <div className="lineup heading">
            <div>
              <h1>Production schedule</h1>
              <p>
                {list.length} work orders · {risk.length} at risk ·{" "}
                {list.filter((w) => !issue(w) && w.state === "Inbound").length}{" "}
                inbound
              </p>
            </div>
            <div className="tools">
              {undoButton}
              <button onClick={() => download(list)}>
                <Download />
                Export CSV
              </button>
              <button
                className="primary"
                onClick={() => {
                  for (const d of dates)
                    for (const m of machines)
                      if (!rows.some((w) => w.machine === m && w.slot === d))
                        return create(d, m);
                  create(day, "");
                }}
              >
                <Plus />
                Log existing order
              </button>
            </div>
          </div>
          <div className="announce" role="status">
            {!saved
              ? "Changes may not persist. Export a CSV before closing. "
              : ""}
            {message}
          </div>
          <div className="workspace">
            <div className="panel">
              <div className="lineup filters">
                <label>
                  <Search />
                  <input
                    placeholder="Search job, PO or machine"
                    type="search"
                    aria-label="Search work orders"
                    value={query}
                    onChange={(e) => {
                      const q = e.target.value;
                      search(q);
                      const match = list.find(
                        (w) =>
                          (!filter || issue(w)) &&
                          [w.name, w.id, w.po, w.machine, w.material]
                            .join(" ")
                            .toLowerCase()
                            .includes(q.trim().toLowerCase()),
                      );
                      if (q.trim() && match && !dates.includes(match.slot))
                        go(match.slot);
                    }}
                  />
                </label>
                <div className="tools">
                  <button
                    aria-pressed={filter}
                    onClick={() => {
                      narrow(!filter);
                      if (!filter) search("");
                      if (!filter && risk.length) {
                        go(risk[0].slot);
                        pick(risk[0].id);
                      }
                    }}
                  >
                    <TriangleAlert />
                    At risk ({risk.length})
                  </button>
                </div>
              </div>
              {filter && (
                <section
                  className="risklist"
                  aria-label="Jobs at risk across all dates"
                >
                  <strong>
                    All shifts · {matches.length}{" "}
                    {matches.length === 1 ? "job" : "jobs"} at risk
                    {query ? " matching your search" : ""}
                  </strong>
                  {matches.map((x) => (
                    <button
                      key={x.id}
                      aria-pressed={x.id === active?.id}
                      onClick={() => {
                        go(x.slot);
                        choose(x);
                      }}
                    >
                      <span>
                        {date(x.slot)} · {x.machine}
                      </span>
                      <b>
                        {x.id} · {x.name}
                      </b>
                      <span>
                        {issue(x)}
                        {issue(x) === "Material late"
                          ? " · Earliest start " + date(transit(x.eta, x.qa))
                          : ""}
                      </span>
                    </button>
                  ))}
                </section>
              )}
              <div className="lineup dates">
                <div className="tools">
                  <button
                    aria-label="Earlier shifts"
                    disabled={!workday(move(day, -3))}
                    onClick={() => go(move(day, -3))}
                  >
                    <ChevronLeft />
                  </button>
                  <label>
                    <CalendarDays />
                    <input
                      type="date"
                      aria-label="First shift"
                      value={day}
                      onChange={(e) => {
                        const d = e.target.value;
                        if (workday(d)) {
                          go(d);
                          notify("");
                        } else
                          notify("Choose a weekday between 1900 and 2099.");
                      }}
                    />
                  </label>
                  <button
                    aria-label="Later shifts"
                    disabled={!workday(move(day, 3))}
                    onClick={() => go(move(day, 3))}
                  >
                    <ChevronRight />
                  </button>
                </div>
                <span>One shift / weekday</span>
              </div>
              <div className="matrix">
                <div className="cap">
                  <span>Machine</span>
                  {dates.map((d) => (
                    <b key={d}>{date(d)}</b>
                  ))}
                </div>
                {machines.map((machine) => (
                  <div className="machine" key={machine}>
                    <div className="name">
                      <Factory />
                      {machine}
                    </div>
                    {dates.map((slot) => {
                      const job = rows.find(
                        (w) => w.machine === machine && w.slot === slot,
                      );
                      return (
                        <div className="cell" key={slot}>
                          <span className="compact">{date(slot)}</span>
                          {!workday(slot) ? (
                            <span>Outside calendar</span>
                          ) : job?.pending ? (
                            <span className="compact-demand">
                              Reserved · {job.id} awaiting order
                            </span>
                          ) : job ? (
                            visible.includes(job) ? (
                              <button
                                aria-description={machine + " " + date(slot)}
                                aria-pressed={active === job}
                                onClick={() => choose(job)}
                                className="tile"
                              >
                                <span>{job.id}</span>
                                <b>{job.name}</b>
                                {badge(job)}
                              </button>
                            ) : (
                              <span>Filtered</span>
                            )
                          ) : (
                            <button
                              className="free"
                              onClick={() => create(slot, machine)}
                              aria-label={
                                "Open shift · Add " + machine + " " + slot
                              }
                            >
                              <Plus />
                              Open
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
              {!visible.length && (
                <p className="empty">
                  {matches.length
                    ? "No matching work in these shifts."
                    : "No matching orders."}
                </p>
              )}
              <div className="lineup foot">
                <span>
                  {visible.length} of {matches.length} matching orders shown
                </span>
                {matches.some((w) => !visible.includes(w)) && (
                  <button
                    onClick={() => {
                      const next =
                        matches.find((w) => w.slot > dates[2]) ?? matches[0];
                      go(next.slot);
                      pick(next.id);
                    }}
                  >
                    Next match <ChevronRight />
                  </button>
                )}
              </div>
            </div>
            <aside id="inspector" className="panel">
              {active ? (
                <>
                  <div className="lineup">
                    <small>
                      {active.machine} / {active.id}
                    </small>
                    <button onClick={() => open(active)}>
                      <Pencil />
                      Edit
                    </button>
                  </div>
                  <h2>{active.name}</h2>
                  {badge(active)}
                  <dl>
                    {[
                      ["Material", active.material],
                      ["Purchase order", active.po || "—"],
                      ...(active.source ? [["Source", active.source]] : []),
                      ["Shift", date(active.slot)],
                      ["Finish by", date(active.due)],
                      ...(active.state === "Inbound"
                        ? [
                            ["Expected arrival", date(active.eta)],
                            [
                              "Inspection",
                              active.qa +
                                (active.qa === 1 ? " weekday" : " weekdays"),
                            ],
                            [
                              "Earliest start",
                              date(transit(active.eta, active.qa)),
                            ],
                          ]
                        : []),
                    ].map(([k, v]) => (
                      <div key={k}>
                        <dt>{k}</dt>
                        <dd>{v}</dd>
                      </div>
                    ))}
                  </dl>
                  {issue(active) ? (
                    <div className="alert">
                      <b>
                        {candidates.length
                          ? "Alternative available"
                          : "Supervisor review needed"}
                      </b>
                      <p>
                        {candidates.length
                          ? "Both jobs meet their deadlines after the swap. Confirm tooling and capacity."
                          : "No eligible swap on this machine. Review stock, inspection or the finish date."}
                      </p>
                      {candidates.map((w) => (
                        <button
                          className="primary"
                          key={w.id}
                          onClick={() => show(w)}
                        >
                          <ArrowLeftRight />
                          Preview swap · {w.id}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <p>
                      {active.state === "Ready"
                        ? "Kit inspected and ready for this shift."
                        : "Within schedule. Confirm inspection before release."}
                    </p>
                  )}
                  {active.po && (
                    <button
                      onClick={() => {
                        showOrder(active.id);
                        viewAs("Materials");
                        window.scrollTo(0, 0);
                      }}
                    >
                      View purchase order
                    </button>
                  )}
                  {active.state !== "Ready" && (
                    <Inspection
                      key={JSON.stringify(active)}
                      job={active}
                      release={() =>
                        update(
                          { ...active, state: "Ready", eta: "" },
                          "Kit released",
                        )
                      }
                    />
                  )}
                  <button
                    className="note"
                    onClick={() => {
                      const text = [
                        active.machine,
                        active.id,
                        active.name,
                        active.po,
                        active.slot,
                        issue(active) || active.state,
                        active.state === "Inbound"
                          ? "Expected arrival " +
                            active.eta +
                            " / Earliest start " +
                            transit(active.eta, active.qa)
                          : "",
                        "Due " + active.due,
                      ]
                        .filter(Boolean)
                        .join(" · ");
                      navigator.clipboard
                        ?.writeText(text)
                        .then(() => notify("Shift note copied"))
                        .catch(() => notify(text)) ?? notify(text);
                    }}
                  >
                    <ClipboardList />
                    Copy shift note
                  </button>
                </>
              ) : (
                <p>Select an order to inspect its schedule.</p>
              )}
            </aside>
          </div>
          <footer>
            Local planning only · Sample data on reset · No live tracking or
            machine dispatch
          </footer>
        </main>
      )}
      {edit && (
        <WorkOrderEditor
          initial={edit}
          list={rows}
          close={() => open(undefined)}
          save={(w) => {
            if (w.pending) {
              showOrder(undefined);
              setRequest(w.id);
            }
            commit(
              [...rows.filter((x) => x.id !== edit.id), w],
              w,
              w.id + " saved",
            );
          }}
          remove={() => {
            const next = rows.filter((w) => w.id !== edit.id);
            commit(next, next[0], edit.id + " removed");
          }}
        />
      )}
      {reset && (
        <Modal name="Reset workspace?" close={() => ask(false)}>
          <p>
            Restore eight production jobs and three unordered requests. This
            replaces local changes.
          </p>
          <div className="tools">
            <button onClick={() => ask(false)}>Cancel</button>
            <button
              className="primary"
              onClick={() => {
                viewAs("Production");
                setRequest(undefined);
                showOrder(undefined);
                commit(
                  [...samples, ...requests],
                  samples[3],
                  "Sample schedule restored",
                );
              }}
            >
              Reset schedule
            </button>
          </div>
        </Modal>
      )}
      {preview && active && (
        <Modal
          name={"Swap shifts on " + active.machine}
          close={() => show(undefined)}
        >
          {[active, preview].map((w) => (
            <p key={w.id}>
              <b>
                {w.id} · {w.name}
              </b>
              <br />
              {date(w.slot)} → {date(w === active ? preview.slot : active.slot)}{" "}
              · Due {date(w.due)}
            </p>
          ))}
          <p>
            Updates this browser only. Confirm supervisor approval before
            changing production.
          </p>
          <div className="tools">
            <button onClick={() => show(undefined)}>Cancel</button>
            <button
              className="primary"
              onClick={() => {
                const next = [
                  ...exchange(active, preview, list),
                  ...rows.filter((x) => x.pending),
                ];
                commit(
                  next,
                  next.find((w) => w.id === preview.id),
                  "Swap saved locally",
                );
              }}
            >
              Apply swap
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
