import { move, samples, type Work } from "./board.ts";
import { jobs, type Job, type Blank } from "./buy.ts";
import { validBlank, drops } from "./nox.ts";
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
  return validBlank(j) ? j : undefined;
}
export { drops };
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
export const checks = [
  "Received full quantity",
  "Verified alloy, temper and dimensions",
  "Checked origin and applicable specifications",
  "Matched mill report to heat / lot",
];
export function cleared(ticks: boolean[], mtr: boolean) {
  return checks.slice(0, mtr ? 4 : 3).every((_, i) => ticks[i] === true);
}
