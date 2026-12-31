import type { Work, Drop, Spec } from "./models.ts";
import { blockers, plateRequest } from "./supply.ts";
import { exchanges, issue } from "./board.ts";

export function assess(w: Work, spec: Spec, d: Drop, list: Work[]) {
  const used = list.reduce(
    (sum, x) =>
      x.id !== w.id && x.backup === d.id ? sum + (x.plate?.qty ?? 0) : sum,
    0,
  );
  const available = { ...d, qty: Math.max(0, d.qty - used) };
  const request = plateRequest(w, spec);
  if (!request) throw Error("Invalid plate requirement");
  const reasons = blockers(request, available);
  const swap =
    reasons.length === 1 && reasons[0] === "Late arrival"
      ? exchanges(w, list).find((x) => {
          const later = plateRequest({ ...w, slot: x.slot }, spec);
          return later && !blockers(later, available).length;
        })
      : undefined;
  const backup: Work = {
    ...w,
    plate: spec,
    backup: d.id,
    review: undefined,
    eta: d.eta,
    state: "Inbound",
  };
  return {
    d: available,
    reasons,
    swap,
    backup:
      !reasons.length && w.state !== "Ready" && !w.backup && !issue(backup)
        ? backup
        : undefined,
  };
}
