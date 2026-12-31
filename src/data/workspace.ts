import type { Work } from "../domain/models.ts";
import { validate } from "../domain/board.ts";
import { samples } from "./samples.ts";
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
export function loadOrders() {
  try {
    return readOrders(localStorage.getItem(key));
  } catch {
    return null;
  }
}
export function saveOrders(rows: Work[]) {
  try {
    localStorage.setItem(key, JSON.stringify(rows));
    return true;
  } catch {
    return false;
  }
}
