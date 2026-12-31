import { validBlank } from "./plate.ts";
import { workday, valid, transit } from "./calendar.ts";
import type { Work } from "./models.ts";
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
  if (
    [w.backup, w.review].some(
      (v) => v !== undefined && (typeof v !== "string" || v.length > 80),
    ) ||
    (w.backup && !w.plate)
  )
    return "Invalid material decision.";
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
    if (!validBlank(p)) return "Invalid plate dimensions or grade.";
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
    "Job,Part,Machine,Shift,Deadline,Material,PO,State,ETA,Inspection weekdays,Issue,Simulated backup,Follow-up",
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
        w.backup ?? "",
        w.review ?? "",
      ]
        .map(cell)
        .join(","),
    ),
  ].join("\r\n");
}
