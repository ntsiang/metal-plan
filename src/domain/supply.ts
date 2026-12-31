import { move } from "./calendar.ts";
import type { Work, Job, Spec, Drop } from "./models.ts";

import { validBlank } from "./plate.ts";

export function plateRequest(w: Work, s: Spec): (Job & Spec) | undefined {
  const j = { ...s, id: w.id, name: w.name, by: move(w.slot, -w.qa) };
  return validBlank(j) ? j : undefined;
}

export function blockers(j: Job & Spec, d: Drop) {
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
export const checks = [
  "Received full quantity",
  "Verified alloy, temper and dimensions",
  "Checked origin and applicable specifications",
  "Matched mill report to heat / lot",
];
export function cleared(ticks: boolean[], mtr: boolean) {
  return checks.slice(0, mtr ? 4 : 3).every((_, i) => ticks[i] === true);
}
