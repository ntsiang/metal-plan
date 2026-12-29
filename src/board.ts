import { plateLines } from "./nox.ts";
import { transit } from "./buy.ts";
export type Work = {
  plate?: import("./supply.ts").Spec;
  id: string;
  name: string;
  machine: string;
  slot: string;
  due: string;
  po: string;
  material: string;
  eta: string;
  qa: number;
  state: "Ready" | "Inbound" | "Hold";
};
export const start = "2027-03-05";
export function move(day: string, n: number) {
  const d = new Date(day + "T00:00Z");
  while (n) {
    d.setUTCDate(d.getUTCDate() + Math.sign(n));
    if (d.getUTCDay() % 6) n -= Math.sign(n);
  }
  return d.toISOString().slice(0, 10);
}
const valid = (s: string) =>
  typeof s === "string" &&
  /^(19|20)\d\d-\d\d-\d\d$/.test(s) &&
  Number.isFinite(Date.parse(s)) &&
  new Date(s).toISOString().slice(0, 10) === s;
export const workday = (s: string) =>
  valid(s) && new Date(s).getUTCDay() % 6 !== 0;
function seed(
  id: string,
  name: string,
  m: number,
  n: number,
  material: string,
  po: string,
  eta = "",
): Work {
  const slot = move(start, n);
  return {
    id,
    name,
    machine: "CNC 0" + m,
    slot,
    due: move(slot, 1),
    po,
    material,
    eta,
    qa: 1,
    state: eta ? "Inbound" : "Ready",
  };
}
export const samples: Work[] = [
  seed("J40", "Spindle brackets", 1, 0, "6061-T651", "PO-402"),
  seed("J44", "Flanged bushings", 1, 1, "C360 brass", "PO-404"),
  seed("J46", "Bearing blocks", 1, 2, "6061-T651", "PO-416", "2027-03-08"),
  {
    ...seed(
      "J41",
      "Fixture base",
      2,
      0,
      "6061-T651 · 1″ × 12″ × 18″",
      "PO-410",
      "2027-03-05",
    ),
    po: "Nox Metals · PO-410",
  },
  seed("B12", "Fixture spacers", 2, 1, "6061-T651", "PO-396"),
  seed("J45", "Locating pins", 3, 0, "304 stainless", "PO-405"),
  seed("J42", "Clamp plates", 3, 1, "7075-T651", "PO-411", "2027-03-04"),
  seed("J47", "Guide rails", 3, 2, "6061-T651", "PO-400"),
];
export function validate(w: Work, others: Work[]) {
  if (
    !w ||
    ![w.id, w.name, w.material, w.machine].every(
      (v) => typeof v === "string" && v.trim() && v.length <= 80,
    ) ||
    typeof w.po !== "string" ||
    w.po.length > 80
  )
    return "Enter a job ID, part, material and machine.";
  if (!/^[A-Za-z0-9_-]{1,24}$/.test(w.id))
    return "Use up to 24 letters, numbers, hyphens or underscores for the job ID.";
  if (w.plate !== undefined) {
    const p = w.plate;
    if (
      !p ||
      typeof p.mtr !== "boolean" ||
      ![p.origin, p.spec, p.compliance].every(
        (v) => typeof v === "string" && v.length <= 40,
      )
    )
      return "Invalid plate requirements.";
    try {
      plateLines([p]);
    } catch {
      return "Invalid plate dimensions or grade.";
    }
  }
  if (!workday(w.slot)) return "Choose a weekday shift between 1900 and 2099.";
  if (!valid(w.due)) return "Enter a valid completion deadline.";
  if (
    !["Inbound", "Ready", "Hold"].includes(w.state) ||
    !Number.isInteger(w.qa) ||
    w.qa < 0 ||
    w.qa > 30
  )
    return "Inspection must take 0–30 whole weekdays.";
  if ((w.state === "Inbound" || w.eta !== "") && !valid(w.eta))
    return "Enter a valid arrival date for inbound material.";
  if (others.some((o) => o.id.toLowerCase() === w.id.toLowerCase()))
    return "This job ID is already in use.";
  if (others.some((o) => o.slot === w.slot && o.machine === w.machine))
    return "This shift is occupied. Choose another date or machine.";
  return "";
}
export function issue(w: Work) {
  if (w.state === "Hold") return "Inspection hold";
  if (w.slot > w.due) return "Past deadline";
  if (w.state === "Inbound" && transit(w.eta, w.qa) > w.slot)
    return "Material late";
  return "";
}
export function exchanges(w: Work, list: Work[]) {
  if (!issue(w) || w.state === "Hold") return [];
  return list
    .filter(
      (v) =>
        v.id !== w.id &&
        v.machine === w.machine &&
        !issue({ ...v, slot: w.slot }) &&
        !issue({ ...w, slot: v.slot }),
    )
    .sort((a, b) => a.slot.localeCompare(b.slot));
}
export function exchange(w: Work, v: Work, list: Work[]) {
  if (!list.includes(w) || !exchanges(w, list).includes(v))
    throw Error("Swap no longer feasible");
  return list.map((x) =>
    x.id === w.id
      ? { ...x, slot: v.slot }
      : x.id === v.id
        ? { ...x, slot: w.slot }
        : x,
  );
}
export function csv(rows: Work[]) {
  const cell = (s: string) =>
    '"' + (/^[=+@\-\t\r]/.test(s) ? "'" : "") + s.replaceAll('"', '""') + '"';
  return [
    "Job,Part,Machine,Shift,Deadline,Material,PO,State,ETA,Inspection weekdays,Issue",
    ...rows.map((w) =>
      [
        w.id,
        w.name,
        w.machine,
        w.slot,
        w.due,
        w.material,
        w.po,
        w.state,
        w.eta,
        String(w.qa),
        issue(w),
      ]
        .map(cell)
        .join(","),
    ),
  ].join("\r\n");
}
