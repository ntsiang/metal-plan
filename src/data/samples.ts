import { move } from "../domain/calendar.ts";
import type { Work, Spec } from "../domain/models.ts";
const plateSpecs: Partial<Record<string, Spec>> = {
  J41: {
    alloy: "6061",
    temper: "T651",
    t: 1,
    w: 12,
    h: 18,
    qty: 1,
    mtr: true,
    compliance: "Domestic",
    origin: "US",
    spec: "ASTM B209",
  },
  J42: {
    alloy: "7075",
    temper: "T651",
    t: 0.5,
    w: 6,
    h: 10,
    qty: 4,
    mtr: true,
    compliance: "Domestic",
    origin: "US",
    spec: "ASTM B209",
  },
};
export const start = "2027-03-05";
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
  seed("J12", "Fixture spacers", 2, 1, "6061-T651", "PO-396"),
  seed("J45", "Locating pins", 3, 0, "304 stainless", "PO-405"),
  seed("J42", "Clamp plates", 3, 1, "7075-T651", "PO-411", "2027-03-04"),
  seed("J47", "Guide rails", 3, 2, "6061-T651", "PO-400"),
];

// Older saved sample orders store only a free-text material description.
export function requirement(w: Work): Spec | undefined {
  if (w.plate) return w.plate;
  const matchesSample = samples.some(
    (s) =>
      s.id === w.id &&
      s.material === w.material &&
      s.po === w.po &&
      s.name === w.name,
  );
  return matchesSample ? plateSpecs[w.id] : undefined;
}

export const requests: Work[] = [
  {
    ...seed("J48", "Fixture riser", 1, 3, "6061-T651", ""),
    pending: true,
    plate: plateSpecs.J41,
  },
  {
    ...seed("J49", "Clamp inserts", 2, 4, "7075-T651", ""),
    pending: true,
    plate: plateSpecs.J42,
  },
  {
    ...seed("J50", "Pump covers", 3, 6, "304 stainless", ""),
    pending: true,
    quoted: true,
    plate: {
      alloy: "304",
      temper: "Annealed",
      t: 0.25,
      w: 10,
      h: 12,
      qty: 2,
      mtr: true,
      origin: "US",
      compliance: "Domestic",
      spec: "ASTM A240",
    },
  },
];
