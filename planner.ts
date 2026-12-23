export type Grade = { alloy: string; temper: string; thickness: number };
export type Size = { w: number; h: number };
export type Order = Grade &
  Size & { qty: number; urgent?: boolean; locked?: boolean };
export type Stock = Grade & Size & { id: string; cost: number };
type Box = Size & { x: number; y: number };
type Part = Box & { line: number; turned: boolean };
type Sheet = Stock & { free: Box[]; parts: Part[] };
export const area = (r: Size) => r.w * r.h;
const integer = (n: number, max = 10000, min = 1) =>
  Number.isInteger(n) && n >= min && n <= max;
export const compatible = (a: Grade, b: Grade) =>
  a.alloy === b.alloy && a.temper === b.temper && a.thickness === b.thickness;

export const keep = (r: Size, min: number) => Math.min(r.w, r.h) >= min;
const rules = [
  "Rack order",
  "Large first",
  "Small first",
  "Long edge",
  "Tight fit",
] as const;
type Rule = (typeof rules)[number];
function validate(
  stock: Stock[],
  orders: Order[],
  gap: number,
  rotate: boolean,
  min: number,
) {
  if (
    typeof rotate !== "boolean" ||
    orders.some((o) =>
      [o.urgent, o.locked].some(
        (v) => v !== undefined && typeof v !== "boolean",
      ),
    )
  )
    throw Error("Invalid rotation or priority setting.");
  if (!integer(min, 10000, 0))
    throw Error("Minimum reusable side must be 0–10,000 whole mm.");
  if (!integer(gap, 50, 0))
    throw Error("Gap must be a whole number from 0 to 50 mm.");
  if (!integer(stock.length, 50) || !integer(orders.length, 20))
    throw Error("Use 1–50 sheets and 1–20 order lines.");
  for (const s of [...stock, ...orders]) {
    if (!integer(s.w) || !integer(s.h))
      throw Error(
        "Width and height must be whole millimetres from 1 to 10,000.",
      );
    if (
      ![s.alloy, s.temper].every(
        (v) => typeof v === "string" && v.trim() === v && v.length > 0,
      ) ||
      !integer(s.thickness, 1000)
    )
      throw Error(
        "Specify alloy, temper and whole thickness from 1 to 1,000 mm.",
      );
  }
  if (
    new Set(stock.map((s) => s.id)).size !== stock.length ||
    stock.some(
      (s) =>
        typeof s.id !== "string" ||
        !/^[A-Za-z0-9_-]{1,24}$/.test(s.id) ||
        !integer(s.cost, 1000000),
    )
  )
    throw Error(
      "Use unique sheet IDs and positive whole dollar costs up to $1M.",
    );
  if (
    orders.some((o) => !integer(o.qty, 100)) ||
    orders.reduce((n, o) => n + o.qty, 0) > 100
  )
    throw Error("Enter positive whole quantities, up to 100 total pieces.");
}
function layout(
  stock: Stock[],
  orders: Order[],
  gap: number,
  rotate: boolean,
  min: number,
  rule: Rule,
  vertical: boolean,
) {
  const sheets: Sheet[] = stock.map((s) => ({
    ...s,
    parts: [],
    free: [{ x: 0, y: 0, w: s.w, h: s.h }],
  }));
  const jobs = orders.flatMap((o, line) =>
    Array.from({ length: o.qty }, () => ({ ...o, line })),
  );
  const score = (r: Size) =>
    rule === "Rack order"
      ? 0
      : rule === "Small first"
        ? area(r)
        : rule === "Long edge"
          ? -Math.max(r.w, r.h)
          : -area(r);
  jobs.sort(
    (a, b) => Number(!!b.urgent) - Number(!!a.urgent) || score(a) - score(b),
  );
  const missing: number[] = [];
  for (const job of jobs) {
    let choice:
      | {
          s: Sheet;
          box: Box;
          w: number;
          h: number;
          turned: boolean;
          price: number;
        }
      | undefined;
    for (const s of sheets) {
      if (!compatible(s, job)) continue;
      const price = s.parts.length ? 0 : s.cost;
      for (const box of s.free) {
        const fits = job.w <= box.w && job.h <= box.h;
        const flip = rotate && !job.locked && job.h <= box.w && job.w <= box.h;
        if (!fits && !flip) continue;
        if (choice) {
          if (rule === "Rack order") continue;
          const diff = area(box) - area(choice.box);
          const cost = price - choice.price;
          if ((rule === "Tight fit" ? diff || cost : cost || diff) >= 0)
            continue;
        }
        const turned = flip && (!fits || (vertical && job.w !== job.h));
        choice = {
          s,
          box,
          price,
          turned,
          w: turned ? job.h : job.w,
          h: turned ? job.w : job.h,
        };
      }
    }
    if (!choice) {
      missing.push(job.line);
      continue;
    }
    const { s, box, w, h, turned } = choice;
    const { x, y } = box;
    s.parts.push({ x, y, w, h, turned, line: job.line });
    // One full-span cut, then trim the occupied strip in the other direction.
    s.free.splice(s.free.indexOf(box), 1);
    for (const r of [
      { x: x + w + gap, y, w: box.w - w - gap, h: vertical ? box.h : h },
      { x, y: y + h + gap, w: vertical ? w : box.w, h: box.h - h - gap },
    ])
      if (r.w > 0 && r.h > 0) s.free.push(r);
  }
  const used = sheets.filter((s) => s.parts.length);
  const total = used.reduce((n, s) => n + area(s), 0);
  const output = used.flatMap((s) => s.parts).reduce((n, p) => n + area(p), 0);
  const leftover = used.flatMap((s) => s.free).reduce((n, r) => n + area(r), 0);
  const reusable = used
    .flatMap((s) => s.free)
    .filter((r) => keep(r, min))
    .reduce((n, r) => n + area(r), 0);
  const urgent = used
    .flatMap((s) => s.parts)
    .filter((p) => orders[p.line].urgent).length;
  return {
    method: rule + (vertical ? " · vertical" : " · horizontal"),
    reusable,
    scrap: leftover - reusable,
    urgent,
    used,
    missing,
    count: jobs.length - missing.length,
    total,
    output,
    leftover,
    loss: total - output - leftover,
    waste: total - output,
    util: total ? (100 * output) / total : 0,
    cost: used.reduce((n, s) => n + s.cost, 0),
  };
}
export type Layout = ReturnType<typeof layout>;
export function rank(a: Layout, b: Layout) {
  return (
    b.urgent - a.urgent ||
    b.count - a.count ||
    b.output - a.output ||
    a.cost - b.cost ||
    a.total - a.output - a.reusable - (b.total - b.output - b.reusable) ||
    a.total - b.total
  );
}
export function compare(
  stock: Stock[],
  orders: Order[],
  gap: number,
  rotate: boolean,
  min = 100,
) {
  validate(stock, orders, gap, rotate, min);
  const candidates = rules.flatMap((rule) =>
    [false, true].map((vertical) =>
      layout(stock, orders, gap, rotate, min, rule, vertical),
    ),
  );
  const first = candidates[0];
  const best = candidates.reduce((a, b) => (rank(a, b) <= 0 ? a : b));
  return { first, best, candidates };
}
export function plan(
  stock: Stock[],
  orders: Order[],
  gap: number,
  rotate: boolean,
  optimize: boolean,
  min = 100,
) {
  if (optimize) return compare(stock, orders, gap, rotate, min).best;
  validate(stock, orders, gap, rotate, min);
  return layout(stock, orders, gap, rotate, min, rules[0], false);
}
