import { useState } from "react";

import {
  compare,
  compatible,
  keep,
  type Stock,
  type Grade,
  type Order,
} from "./planner.ts";
import { grades, scenarios, demo } from "./demo.ts";

const grade = (s: Grade) =>
  s.alloy + "-" + s.temper + " / " + s.thickness + " mm";
const size = (s: Order | { w: number; h: number }) => s.w + " × " + s.h;
const colors = ["#ff9d1c", "#c7cdd5", "#f0f3f7", "#ffcd82", "#8a95a3"];
const letter = (i: number) => String.fromCharCode(65 + i);
const sqm = (n: number) => Number((n / 1e6).toFixed(6)) + " m²";
type Line = Order & { tag: number };
const labelLines = (orders: Order[]) => orders.map((o, tag) => ({ ...o, tag }));
function Results({
  orders,
  stock,
  min,
  gap,
  rotate,
}: {
  orders: Line[];
  stock: Stock[];
  min: number;
  gap: number;
  rotate: boolean;
}) {
  const [base, setBase] = useState(false);
  let best, first;
  try {
    ({ best, first } = compare(stock, orders, gap, rotate, min));
  } catch (e) {
    return (
      <article role="alert">
        {e instanceof Error ? e.message : "Check inputs"}
      </article>
    );
  }
  const current = base ? first : best;
  return (
    <section>
      <article>
        <small>01 / PLAN COMPARISON</small>
        <h2>
          {best.missing.length || first.missing.length
            ? !best.count
              ? "No pieces fit"
              : best.missing.length
                ? "Shortage · " + best.missing.length + " unplaced"
                : "All pieces fit · baseline incomplete"
            : best.cost < first.cost
              ? "$" + (first.cost - best.cost) + " less in modeled stock cost"
              : best.cost === first.cost
                ? "Equal modeled stock cost"
                : "Baseline costs $" + (best.cost - first.cost) + " less"}
        </h2>
        <div className="scroll">
          <table aria-label="Cut plan comparison">
            <thead>
              <tr>
                {["Plan", "Filled", "Yield", "Unused", "Stock $"].map((x) => (
                  <th key={x}>{x}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[best, first].map((p, i) => (
                <tr key={i} className={base === !!i ? "accent" : ""}>
                  <td>{i ? "Baseline" : "Selected"}</td>
                  <td>
                    {p.count}/{p.count + p.missing.length}
                  </td>
                  <td>{p.total ? p.util.toFixed(1) + "%" : "—"}</td>
                  <td>{sqm(p.waste)}</td>
                  <td>${p.cost}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          {(best.missing.length > 0 || first.missing.length > 0) && (
            <b>Partial costs exclude missing work. </b>
          )}
          Full sheet charges only · No credit for reusable stock. Unused
          includes remnants, scrap and gap loss.
        </p>
        {best.count < first.count && (
          <p role="status">
            Tradeoff · Filling more rush pieces leaves fewer total pieces
            complete.
          </p>
        )}
        {orders.some((o) => o.urgent) && (
          <p>
            <b>Rush pieces filled</b> · Selected {best.urgent} / Baseline{" "}
            {first.urgent}. Rush takes precedence over total quantity.
          </p>
        )}
        <details>
          <summary>How the plans are compared</summary>
          <p>
            Ten layouts compete, including the baseline. Both prioritize rush
            pieces. Baseline uses the first available fit in rack order, cutting
            horizontally first. Alternatives vary part order, fit, split
            direction and orientation preference.
          </p>
          <p>
            Selection favors rush count, total count, part area, lower stock
            charge, less unrecoverable loss, then smaller opened area. Yield is
            part area divided by opened area. No labor, resale or scheduling
            costs. Partial costs cover placed work only.
          </p>
        </details>
      </article>
      <div className="bar">
        <small>02 / CUT MAPS</small>
        <div>
          {["Selected", "Baseline"].map((x, i) => (
            <button
              key={x}
              aria-pressed={base === !!i}
              onClick={() => setBase(!!i)}
            >
              {x}
            </button>
          ))}
        </div>
      </div>
      <article>
        <div className="bar">
          <b>{current.method} first</b>
          <span>
            {current.used.length}{" "}
            {current.used.length === 1 ? "sheet" : "sheets"} opened
          </span>
        </div>
        {current.missing.length > 0 && (
          <p role="alert">
            Unplaced pieces · {current.missing.length}. Review the affected
            lines below.
          </p>
        )}
        {orders.map((o, line) => {
          const matches = stock.filter((s) => compatible(s, o));
          const normal = matches.some((s) => s.w >= o.w && s.h >= o.h);
          const turned = matches.some((s) => s.w >= o.h && s.h >= o.w);
          const shortage = !matches.length
            ? "No matching grade or thickness"
            : !normal && !turned
              ? "Exceeds stock size"
              : !normal && (!rotate || o.locked)
                ? "Rotation restricted"
                : "No remaining fit in this layout";
          const left = current.missing.filter((i) => i === line).length;
          return (
            <div className="trace" key={line}>
              <b>
                {letter(o.tag)} {o.urgent ? "· Rush" : ""} · {o.qty - left}/
                {o.qty}
              </b>
              <span>
                {current.used
                  .map((s) => {
                    const count = s.parts.filter((p) => p.line === line).length;
                    return count ? s.id + " × " + count : "";
                  })
                  .filter(Boolean)
                  .join(" · ")}
              </span>
              {!!left && <em>{shortage}</em>}
            </div>
          );
        })}
        {current.total > 0 && (
          <>
            <div className="meter">
              {[
                current.output,
                current.reusable,
                current.scrap,
                current.loss,
              ].map((n, i) => (
                <i key={i} style={{ width: (n / current.total) * 100 + "%" }} />
              ))}
            </div>
            <div className="legend">
              {["Parts", "Reusable", "Scrap", "Gap"].map((x, i) => (
                <span key={x}>
                  {x}{" "}
                  {sqm(
                    [
                      current.output,
                      current.reusable,
                      current.scrap,
                      current.loss,
                    ][i],
                  )}
                </span>
              ))}
            </div>
          </>
        )}
      </article>
      {current.used.map((s) => (
        <article key={s.id}>
          <div className="bar">
            <b>
              {s.id} · {grade(s)}
            </b>
            <span>{size(s)} mm</span>
          </div>
          <div className="drawing">
            <svg
              role="img"
              aria-label={s.id + " cut layout"}
              viewBox={"0 0 " + s.w + " " + s.h}
            >
              <defs>
                <pattern
                  id={"stripe" + s.id}
                  width="16"
                  height="16"
                  patternUnits="userSpaceOnUse"
                >
                  <path d="M0 16L16 0" stroke="#74818b" strokeWidth="3" />
                </pattern>
              </defs>
              {s.free.map((r, i) => (
                <rect
                  key={i}
                  x={r.x}
                  y={r.y}
                  width={r.w}
                  height={r.h}
                  fill={!keep(r, min) ? "#383c40" : "url(#stripe" + s.id + ")"}
                />
              ))}
              {s.parts.map((r, i) => (
                <g key={i}>
                  <title>
                    {letter(orders[r.line].tag)} · {size(r)} at {r.x}, {r.y}
                  </title>
                  <rect
                    x={r.x}
                    y={r.y}
                    width={r.w}
                    height={r.h}
                    fill={colors[orders[r.line].tag % 5]}
                    stroke="#08090a"
                  />
                  <text
                    x={r.x + r.w / 2}
                    y={r.y + r.h / 2}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fontSize={Math.min(r.w / 3, r.h / 2, s.w / 22)}
                  >
                    {letter(orders[r.line].tag)}
                    {r.turned ? " ↻" : ""}
                  </text>
                </g>
              ))}
            </svg>
          </div>
          <details>
            <summary>{s.parts.length} pieces · placement list (mm)</summary>
            {s.parts.map((r, i) => (
              <p key={i}>
                {letter(orders[r.line].tag)}
                {r.turned ? " ↻" : ""} · {size(r)} at x {r.x}, y {r.y}
              </p>
            ))}
          </details>
          <p>
            Hatched · reusable (mm) ·{" "}
            {s.free
              .filter((r) => keep(r, min))
              .map(size)
              .join(", ") || "None"}
          </p>
        </article>
      ))}
      <p>
        ↻ Rotated 90° · Grey offcuts fall below the minimum side. Coordinates
        start at the top left.
      </p>
    </section>
  );
}
function App() {
  const [revision, resetResults] = useState(0);
  const [example, choose] = useState(0);
  const [orders, set] = useState<Line[]>(labelLines(demo)),
    [stock, rack] = useState<Stock[]>(scenarios[0].stock),
    [min, threshold] = useState(100),
    [gap, G] = useState(3),
    [rotate, R] = useState(true);
  function load(i: number) {
    choose(i);
    set(labelLines(scenarios[i].orders));
    rack(scenarios[i].stock);
    threshold(100);
    G(3);
    R(true);
    resetResults((n) => n + 1);
  }
  function field(
    label: string,
    n: number,
    update: (v: number) => void,
    min: number,
    max: number,
  ) {
    return (
      <label>
        {label}
        <input
          type="number"
          required
          min={min}
          max={max}
          value={Number.isNaN(n) ? "" : n}
          onChange={(e) => update(e.target.valueAsNumber)}
        />
      </label>
    );
  }
  return (
    <>
      <main>
        <div className="bar">
          <h1>
            Sheet planner<span>.</span>
          </h1>
          <div className="bar">
            <select
              aria-label="Example batch"
              value={example}
              onChange={(e) => load(+e.target.value)}
            >
              {scenarios.map((v, i) => (
                <option key={i} value={i}>
                  {v.name}
                </option>
              ))}
            </select>
            <button onClick={() => load(example)}>Reset demo</button>
          </div>
        </div>
        <div className="hint">
          Example · {scenarios[example].note} <a href="#results">View plan ↓</a>{" "}
          <a href="#stock">Edit stock ↓</a>
        </div>
        <div className="grid">
          <section>
            <article>
              <small>ORDER LINES / MM</small>
              <p className="fieldWarning">
                Check highlighted inputs. Use whole millimetres and positive
                quantities.
              </p>
              <div className="bar">
                {field("Gap (mm)", gap, G, 0, 50)}
                {field("Min. reuse side", min, threshold, 0, 10000)}
                <label>
                  <input
                    type="checkbox"
                    checked={rotate}
                    onChange={(e) => R(e.target.checked)}
                  />{" "}
                  Allow 90° rotation
                </label>
              </div>
              {orders.map((o, i) => {
                const edit = (patch: Partial<Order>) =>
                  set(orders.map((v, j) => (j === i ? { ...v, ...patch } : v)));
                return (
                  <div className="line" key={o.tag}>
                    <div className="bar">
                      <strong style={{ background: colors[o.tag % 5] }}>
                        {letter(o.tag)}
                      </strong>
                      <select
                        aria-label={"Material " + letter(o.tag)}
                        value={grades.findIndex((g) => grade(g) === grade(o))}
                        onChange={(e) => edit(grades[+e.target.value])}
                      >
                        {grades.map((g, j) => (
                          <option key={j} value={j}>
                            {grade(g)}
                          </option>
                        ))}
                      </select>
                      <button
                        aria-label={"Remove " + letter(o.tag)}
                        disabled={orders.length === 1}
                        onClick={() => set(orders.filter((_, j) => i !== j))}
                      >
                        ×
                      </button>
                    </div>
                    <div className="bar">
                      {field("Width", o.w, (w) => edit({ w }), 1, 10000)}
                      {field("Height", o.h, (h) => edit({ h }), 1, 10000)}
                      {field("Qty", o.qty, (qty) => edit({ qty }), 1, 100)}
                    </div>
                    <div className="bar">
                      <label>
                        <input
                          type="checkbox"
                          checked={!!o.urgent}
                          onChange={(e) => edit({ urgent: e.target.checked })}
                        />{" "}
                        Rush
                      </label>
                      <label>
                        <input
                          type="checkbox"
                          checked={!!o.locked}
                          onChange={(e) => edit({ locked: e.target.checked })}
                        />{" "}
                        Lock orientation
                      </label>
                    </div>
                  </div>
                );
              })}
              <button
                disabled={orders.length >= 20}
                onClick={() => {
                  let tag = 0;
                  while (orders.some((o) => o.tag === tag)) tag++;
                  set([...orders, { ...demo[0], qty: 1, tag }]);
                }}
              >
                + Add line
              </button>
            </article>
            <article>
              <small id="stock">STOCK / ONE PER ID</small>
              <p className="fieldWarning">
                Enter positive whole values for each sheet.
              </p>
              <p>
                Each sheet or remnant can be used once. Enter full stock cost in
                USD.
              </p>
              {stock.map((s, i) => {
                const patch = (fields: Partial<Stock>) =>
                  rack(
                    stock.map((v, j) => (i === j ? { ...v, ...fields } : v)),
                  );
                return (
                  <div className="line" key={s.id}>
                    <div className="bar">
                      <b>{s.id}</b>
                      <select
                        aria-label={"Grade " + s.id}
                        value={grades.findIndex((g) => grade(g) === grade(s))}
                        onChange={(e) => patch(grades[+e.target.value])}
                      >
                        {grades.map((g, j) => (
                          <option value={j} key={j}>
                            {grade(g)}
                          </option>
                        ))}
                      </select>
                      <button
                        aria-label={"Remove " + s.id}
                        onClick={() => rack(stock.filter((v) => v !== s))}
                      >
                        ×
                      </button>
                    </div>
                    <div className="bar">
                      {field("Width", s.w, (w) => patch({ w }), 1, 10000)}
                      {field("Height", s.h, (h) => patch({ h }), 1, 10000)}
                      {field(
                        "Cost $",
                        s.cost,
                        (cost) => patch({ cost }),
                        1,
                        1000000,
                      )}
                    </div>
                  </div>
                );
              })}
              <button
                disabled={stock.length >= 50}
                onClick={() => {
                  let n = 1;
                  while (stock.some((s) => s.id === "P" + n)) n++;
                  rack([...stock, { ...scenarios[0].stock[0], id: "P" + n }]);
                }}
              >
                + Add sheet
              </button>
            </article>
          </section>
          <div id="results">
            <Results key={revision} {...{ orders, gap, rotate, stock, min }} />
          </div>
        </div>
      </main>
    </>
  );
}
import { Buyer } from "./Buyer";

export default function Archive() {
  const lab = new URLSearchParams(location.search).has("lab");
  const [shop, show] = useState(true);

  const toggle = (v: boolean) => {
    show(v);
    window.scrollTo(0, 0);
  };
  return (
    <>
      <header>
        <strong>
          <i aria-hidden="true" />
          METAL PLAN
        </strong>
        <nav>
          <a
            href="./"
            aria-current={shop && !lab ? "page" : undefined}
            onClick={(e) => {
              if (!lab) {
                e.preventDefault();
                toggle(true);
              }
            }}
          >
            Shop floor
          </a>
          {!lab && (
            <a
              href="#buy"
              aria-current={!shop ? "page" : undefined}
              onClick={(e) => {
                e.preventDefault();
                toggle(false);
              }}
            >
              Buying desk
            </a>
          )}
          <a aria-current={lab ? "page" : undefined} href="?lab">
            Cut lab
          </a>
        </nav>
        <span>Independent simulation · Synthetic data</span>
      </header>
      {lab ? <App /> : <Buyer shop={shop} show={toggle} />}
    </>
  );
}
