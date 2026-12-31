export function move(day: string, n: number) {
  if (!Number.isSafeInteger(n) || !valid(day))
    throw RangeError("Invalid weekday offset");
  const d = new Date(day + "T00:00Z");
  // Move one calendar day at a time, counting only weekdays toward the offset.
  while (n) {
    d.setUTCDate(d.getUTCDate() + Math.sign(n));
    if (!Number.isFinite(d.getTime())) throw RangeError("Date out of range");
    if (d.getUTCDay() % 6) n -= Math.sign(n);
  }
  return d.toISOString().slice(0, 10);
}
export const valid = (s: string) =>
  typeof s === "string" &&
  /^(19|20)\d\d-\d\d-\d\d$/.test(s) &&
  Number.isFinite(Date.parse(s)) &&
  new Date(s).toISOString().slice(0, 10) === s;
export const workday = (s: string) =>
  valid(s) && new Date(s).getUTCDay() % 6 !== 0;
export const date = (s: string) =>
  new Date(s + "T00:00:00Z").toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
export function transit(ship: string, days: number) {
  if (!Number.isInteger(days) || days < 0 || days > 60 || !valid(ship))
    throw Error("Invalid transit estimate");
  return move(ship, days);
}
