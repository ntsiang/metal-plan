import { validate } from "./board.ts";
import { drops } from "../data/drops.ts";
import { plateRequest, blockers } from "./supply.ts";
import { move, workday } from "./calendar.ts";
import type { Work } from "./models.ts";

export type Offer = {
  source: string;
  unit: number;
  freight: number;
  eta: string;
  total: number;
};
export function offers(job: Work, rows: Work[]): Offer[] {
  const p = job.plate;
  if (!job.pending || job.po || !p || job.slot > job.due || validate(job, []))
    return [];
  const request = plateRequest(job, p);
  if (!request) return [];
  const results: Offer[] = [];
  for (const d of drops) {
    const allocated = rows.reduce(
      (n, x) => n + (x.source === d.id ? (x.plate?.qty ?? 0) : 0),
      0,
    );
    if (!blockers(request, { ...d, qty: d.qty - allocated }).length)
      results.push({
        source: d.id,
        unit: d.price,
        freight: d.freight,
        eta: d.eta,
        total: d.price * p.qty + d.freight,
      });
  }
  // Synthetic pricing rules for two supported aluminum grades.
  const rate = p.alloy === "6061" ? 0.68 : p.alloy === "7075" ? 1.25 : 0;
  if (
    rate &&
    p.temper === "T651" &&
    (!p.origin || p.origin === "US") &&
    (!p.compliance || p.compliance === "Domestic") &&
    (!p.spec || p.spec === "ASTM B209") &&
    request.by >= "2027-03-08" &&
    (p.alloy === "6061" || job.quoted)
  ) {
    const unit = Math.ceil(p.t * p.w * p.h * rate);
    const total = unit * p.qty + 32;
    // Only offer prices that can be persisted as exact whole-dollar amounts.
    if (unit > 0 && Number.isSafeInteger(total))
      results.push({
        source: "Cut to size",
        unit,
        freight: 32,
        eta: "2027-03-08",
        total,
      });
  }
  return results.sort((a, b) => a.total - b.total);
}
export function order(rows: Work[], id: string, source: string): Work {
  const job = rows.find((x) => x.id === id);
  const offer = job && offers(job, rows).find((x) => x.source === source);
  if (
    !job ||
    !offer ||
    !workday(job.slot) ||
    job.slot > job.due ||
    move(offer.eta, job.qa) > job.slot
  )
    throw Error("Offer unavailable for this shift");
  return {
    ...job,
    pending: false,
    quoted: false,
    source,
    total: offer.total,
    po: "Nox · SIM-" + job.id,
    eta: offer.eta,
    state: "Inbound",
  };
}
