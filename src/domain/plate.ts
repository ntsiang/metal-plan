import type { Blank } from "./models.ts";
export function validBlank(j: Blank) {
  return (
    [j.alloy, j.temper].every(
      (v) => typeof v === "string" && /^[a-zA-Z0-9-]{1,16}$/.test(v),
    ) &&
    [j.t, j.w, j.h].every((n) => Number.isFinite(n) && n > 0 && n <= 10000) &&
    Number.isSafeInteger(j.qty) &&
    j.qty > 0 &&
    j.qty <= 10000
  );
}
