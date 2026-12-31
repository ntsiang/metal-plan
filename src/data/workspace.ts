import type { Work } from "../domain/models.ts";
import { validate } from "../domain/board.ts";
import { samples, requests } from "./samples.ts";
// Keep the original storage key so existing schedules survive the product rename.
const key = "apex.orders.v1";

export function readOrders(raw: string | null): Work[] {
  if (raw === null) return samples;
  const data: Work[] = JSON.parse(raw);
  if (
    !Array.isArray(data) ||
    data.some((w, i) => validate(w, data.slice(0, i)))
  )
    throw Error("Invalid saved schedule");
  // Preserve edits to the original spacer sample without colliding with custom IDs.
  if (data.some((w) => w.id.toUpperCase() === "J12")) return data;
  return data.map((w) =>
    w.id === "B12" && w.name === "Fixture spacers" && w.po === "PO-396"
      ? { ...w, id: "J12" }
      : w,
  );
}
function loadOrders(raw: string | null) {
  try {
    const rows = readOrders(raw).map((row) => {
      // Old backup estimates did not represent purchases. Hold unknown dates for review.
      const { backup, review, ...w } = row as Work & {
        backup?: string;
        review?: string;
      };
      if (!backup || w.state === "Ready") return w;
      const original = samples.find((x) => x.id === w.id && x.po === w.po);
      return original?.eta
        ? { ...w, eta: original.eta }
        : { ...w, eta: "", state: "Hold" as const };
    });
    if (rows.some((x) => x.pending !== undefined)) return rows;
    return [...rows, ...requests.filter((x) => !validate(x, rows))];
  } catch {
    return null;
  }
}
// Compare with the exact snapshot this tab opened before replacing local changes.
export function openWorkspace() {
  let snapshot: string | null;
  try {
    snapshot = localStorage.getItem(key);
  } catch {
    return { initial: null, save: () => false as const };
  }
  const initial = loadOrders(snapshot);
  return {
    initial,
    save(rows: Work[]) {
      try {
        if (localStorage.getItem(key) !== snapshot) return "conflict" as const;
        const next = JSON.stringify(rows);
        localStorage.setItem(key, next);
        snapshot = next;
        return true;
      } catch {
        return false;
      }
    },
  };
}
