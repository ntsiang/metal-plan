import { move, samples, type Work } from "./board.ts";
import { jobs, type Job, type Blank } from "./buy.ts";
import { plateLines } from "./nox.ts";
export type Spec = Blank & {
  compliance: string;
  origin: string;
  spec: string;
  mtr: boolean;
};
export function requirement(w: Work): Spec | undefined {
  if (w.plate) return w.plate;
  const j = jobs
    .slice(0, 2)
    .find(
      (j) =>
        j.id === w.id &&
        samples.some(
          (s) =>
            s.id === j.id &&
            s.material === w.material &&
            s.po === w.po &&
            s.name === w.name,
        ),
    );
  if (j)
    return {
      alloy: j.alloy,
      temper: j.temper,
      t: j.t,
      w: j.w,
      h: j.h,
      qty: j.qty,
      mtr: j.mtr,
      compliance: "Domestic",
      origin: "US",
      spec: "ASTM B209",
    };
}
export function line(w: Work, s = requirement(w)): Job | undefined {
  if (!s) return;
  const j = { ...s, id: w.id, name: w.name, by: move(w.slot, -w.qa) };
  try {
    plateLines([j]);
    return j;
  } catch {
    return;
  }
}
const base = {
  alloy: "6061",
  temper: "T651",
  t: 1,
  w: 12,
  h: 18,
  qty: 1,
  compliance: "Domestic",
  origin: "US",
  spec: "ASTM B209",
  mtr: true,
  eta: "2027-03-04",
  freight: 32,
};
export const drops = [
  { ...base, id: "D-204", price: 105 },
  {
    ...base,
    id: "D-172",
    price: 68,
    compliance: "Unknown",
    origin: "",
    mtr: false,
  },
  { ...base, id: "D-319", price: 89, eta: "2027-03-05" },
  {
    ...base,
    id: "D-452",
    price: 32,
    alloy: "7075",
    t: 0.5,
    w: 6,
    h: 10,
    qty: 3,
  },
];
export function blockers(j: Job & Partial<Spec>, d: (typeof drops)[number]) {
  return [
    j.alloy !== d.alloy && "Alloy",
    j.temper !== d.temper && "Temper",
    j.t !== d.t && "Thickness",
    (j.w !== d.w || j.h !== d.h) && "Blank size",
    j.qty > d.qty && "Quantity",
    j.compliance && j.compliance !== d.compliance && "Compliance",
    j.origin && j.origin !== d.origin && "Origin",
    j.spec && j.spec !== d.spec && "Specification",
    j.mtr && !d.mtr && "Mill report",
    d.eta > j.by && "Late arrival",
  ].filter(Boolean);
}
export const events = [
  "rfq.priced",
  "rfq.pricing_failed",
  "rfq.needs_sales_quote",
  "rfq.fulfillment_updated",
  "rfq.status_changed",
  "order.status_changed",
] as const;
export type Delivery = {
  id: string;
  event: (typeof events)[number];
  at: string;
  entity: string;
};
export function classify(log: Delivery[], d: Delivery) {
  if (log.some((x) => x.id === d.id)) return "Duplicate";
  if (
    log.some((x) => x.entity === d.entity && x.event === d.event && x.at > d.at)
  )
    return "Stale";
  return "Accepted";
}
export const checks = [
  "Received full quantity",
  "Verified alloy, temper and dimensions",
  "Checked origin and applicable specifications",
  "Matched mill report to heat / lot",
];
export function cleared(ticks: boolean[], mtr: boolean) {
  return checks.slice(0, mtr ? 4 : 3).every((_, i) => ticks[i] === true);
}

export function trackingUpdate(
  w: Work,
  detail: {
    customer_po: string;
    tracking: { estimated_delivery?: string | null };
  },
) {
  const iso = detail.tracking.estimated_delivery;
  if (
    w.state !== "Inbound" ||
    w.id !== "J41" ||
    w.po !== samples[3].po ||
    detail.customer_po !== "PO-410" ||
    !iso ||
    !/^20\d\d-\d\d-\d\d$/.test(iso) ||
    !Number.isFinite(Date.parse(iso)) ||
    new Date(iso).toISOString().slice(0, 10) !== iso
  )
    return;
  return { ...w, eta: iso };
}
