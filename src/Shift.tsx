import { Activity, Materials } from "./MaterialsActivity.tsx";
import { useState, useRef, useLayoutEffect, type ReactNode } from "react";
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
  X,
  Settings2,
  Factory,
} from "lucide-react";
import {
  type Work,
  samples,
  start,
  move,
  validate,
  workday,
  issue,
  exchange,
  exchanges,
  csv,
} from "./board.ts";
import { date, transit, jobs } from "./buy.ts";
import { Supplier } from "./Supplier";
import "./shift.css";

const key = "apex.orders.v1";
function load() {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return samples;
    const data: Work[] = JSON.parse(raw);
    if (
      !Array.isArray(data) ||
      data.some((w, i) => validate(w, data.slice(0, i)))
    )
      throw Error();
    return data;
  } catch {
    return null;
  }
}
function Modal({
  name,
  close,
  children,
}: {
  name: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog ref={ref} onCancel={close} aria-label={name}>
      <div className="lineup">
        <h2>{name}</h2>
        <button aria-label="Close" onClick={close}>
          <X />
        </button>
      </div>
      {children}
    </dialog>
  );
}
function Editor({
  initial,
  list,
  save,
  remove,
  close,
}: {
  initial: Work;
  list: Work[];
  save: (w: Work) => void;
  remove: () => void;
  close: () => void;
}) {
  const [w, set] = useState(initial),
    [err, error] = useState(""),
    [confirm, ask] = useState(false);
  function field(
    k: Exclude<keyof Work, "state" | "plate">,
    label: string,
    type = "text",
  ) {
    return (
      <label>
        {label}
        <input
          type={type}
          maxLength={80}
          value={Number.isNaN(w[k]) ? "" : w[k]}
          onChange={(e) => {
            error("");
            set({
              ...w,
              ...(k === "material"
                ? {
                    plate: undefined,
                    ...(initial.id ? { state: "Hold" as const } : {}),
                  }
                : {}),
              [k]: type === "number" ? e.target.valueAsNumber : e.target.value,
            });
          }}
        />
      </label>
    );
  }
  return (
    <Modal
      name={initial.id ? "Edit work order" : "New work order"}
      close={close}
    >
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          const next = {
            ...w,
            id: w.id.trim(),
            material: w.material.trim(),
            po: w.po.trim(),
            machine: w.machine.trim().toUpperCase(),
            name: w.name.trim(),
          };
          const msg = validate(
            next,
            list.filter((x) => x.id !== initial.id),
          );
          if (msg) error(msg);
          else save(next);
        }}
      >
        <div className="fields">
          {field("id", "Job ID")}
          {field("name", "Part name")}
          {field("machine", "Machine")}
          {field("slot", "Scheduled shift", "date")}
          {field("due", "Finish by", "date")}
          {field("material", "Material / size")}
          {field("po", "Supplier / purchase order")}
          <label>
            Material status
            <select
              value={w.state}
              onChange={(e) =>
                set({ ...w, state: e.target.value as Work["state"] })
              }
            >
              {["Ready", "Inbound", "Hold"].map((x) => (
                <option
                  disabled={
                    x === "Ready" &&
                    (initial.state !== "Ready" ||
                      initial.material !== w.material)
                  }
                  key={x}
                >
                  {x}
                </option>
              ))}
            </select>
          </label>
          {w.state === "Inbound" && (
            <>
              {field("eta", "Expected arrival", "date")}
              {field("qa", "Inspection time (business days)", "number")}
            </>
          )}
        </div>
        <p>One shift per machine per weekday. A new machine name adds a row.</p>
        {err && <p role="alert">{err}</p>}
        <div className="lineup">
          {initial.id && (
            <button
              className="danger"
              type="button"
              onClick={() => (confirm ? remove() : ask(true))}
            >
              {confirm ? "Confirm removal" : "Remove"}
            </button>
          )}
          <button type="button" onClick={close}>
            Cancel
          </button>
          <button className="primary">Save order</button>
        </div>
      </form>
    </Modal>
  );
}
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
  a.download = "apex-work-orders.csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
export function Shift() {
  const [view, viewAs] = useState("Production");
  const [epoch, restart] = useState(0);
  const [initial] = useState(load);
  const [list, set] = useState(initial ?? samples);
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
    [preview, show] = useState<Work>(),
    [api, connect] = useState(false);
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
    history(back ? undo.slice(0, -1) : [...undo.slice(-9), list]);
    set(next);
    focus(w);
    open(undefined);
    show(undefined);
    ask(false);
    notify(msg);
    try {
      localStorage.setItem(key, JSON.stringify(next));
      store(true);
    } catch {
      store(false);
    }
  }
  const props = {
    list,
    save: (w: Work, msg: string) =>
      commit(
        list.map((x) => (x.id === w.id ? w : x)),
        w,
        msg,
      ),
    show: (w: Work) => {
      focus(w);
      viewAs("Production");
    },
  };
  const target = list.find((w) => w.id === selected) ?? list[0];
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
          APEX PRECISION
        </strong>
        <div className="tools">
          <span>
            {saved ? "Local workspace" : "Storage unavailable · unsaved"}
          </span>
          <button onClick={() => connect(true)}>
            <Settings2 />
            Nox sandbox
          </button>
          <button onClick={() => ask(true)}>
            <RotateCcw />
            Reset
          </button>
        </div>
      </header>
      <nav className="snav" aria-label="Workspace">
        {["Production", "Materials", "Activity"].map((v) => (
          <button
            key={v}
            aria-current={view === v ? "page" : undefined}
            onClick={() => viewAs(v)}
          >
            {v}
          </button>
        ))}
      </nav>
      <main hidden={view !== "Activity"}>
        <Activity key={epoch} {...props} />
      </main>
      {view === "Materials" && (
        <main>
          {target ? (
            <Materials {...props} w={target} select={pick} />
          ) : (
            <p>Add a work order in Production first.</p>
          )}
        </main>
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
              <button
                disabled={!undo.length}
                onClick={() => {
                  const before = undo.at(-1)!;
                  commit(
                    before,
                    before.find(issue) ?? before[0],
                    "Last change undone",
                    true,
                  );
                }}
              >
                <Undo2 />
                Undo
              </button>
              <button onClick={() => download(list)}>
                <Download />
                Export CSV
              </button>
              <button
                className="primary"
                onClick={() => {
                  for (const d of dates)
                    for (const m of machines)
                      if (!list.some((w) => w.machine === m && w.slot === d))
                        return create(d, m);
                  create(day, "");
                }}
              >
                <Plus />
                New order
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
                      const job = list.find(
                        (w) => w.machine === machine && w.slot === slot,
                      );
                      return (
                        <div className="cell" key={slot}>
                          <span className="compact">{date(slot)}</span>
                          {job ? (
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
                      ["Supplier / purchase order", active.po || "—"],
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
                  <button
                    onClick={() => {
                      pick(active.id);
                      viewAs("Materials");
                      window.scrollTo(0, 0);
                    }}
                  >
                    Review materials
                  </button>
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
        <Editor
          initial={edit}
          list={list}
          close={() => open(undefined)}
          save={(w) =>
            commit(
              [...list.filter((x) => x.id !== edit.id), w],
              w,
              w.id + " saved",
            )
          }
          remove={() => {
            const next = list.filter((w) => w.id !== edit.id);
            commit(next, next[0], edit.id + " removed");
          }}
        />
      )}
      {reset && (
        <Modal name="Reset workspace?" close={() => ask(false)}>
          <p>
            Replace your local orders with the eight sample jobs. Export a CSV
            first if you need a copy.
          </p>
          <div className="tools">
            <button onClick={() => ask(false)}>Cancel</button>
            <button
              className="primary"
              onClick={() => {
                restart(epoch + 1);
                viewAs("Production");
                commit(samples, samples[3], "Sample schedule restored");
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
                const next = exchange(active, preview, list);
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
      {api && (
        <Modal name="Nox sandbox" close={() => connect(false)}>
          <p>
            Independent connection check using one fixed fixture plate. Your
            schedule stays local.
          </p>
          <Supplier jobs={[jobs[0]]} />
        </Modal>
      )}
    </div>
  );
}
