import { transit } from "../domain/calendar.ts";
export const friday = "2027-03-05",
  monday = "2027-03-08";
export function review(delay: number, kit: boolean, flex: boolean) {
  const arrival = transit("2027-03-03", delay);
  const cleared = transit(arrival, 1);
  const conflict = cleared > friday;
  const reason = !conflict
    ? "The original sequence still works."
    : !kit
      ? "J12 is awaiting inspection."
      : !flex
        ? "J41 must finish Friday."
        : cleared > monday
          ? "J41 cannot start by Monday."
          : "";
  return { arrival, cleared, conflict, reason, canSwap: !reason };
}
