export const grades = [
  { alloy: "6061", temper: "T6", thickness: 3 },
  { alloy: "5052", temper: "H32", thickness: 2 },
  { alloy: "6061", temper: "T4", thickness: 3 },
  { alloy: "6061", temper: "T6", thickness: 5 },
];
export const stock = [
  { ...grades[0], id: "S01", w: 2000, h: 1000, cost: 210 },
  { ...grades[0], id: "R02", w: 1200, h: 800, cost: 98 },
  { ...grades[1], id: "R03", w: 900, h: 600, cost: 74 },
  { ...grades[2], id: "S04", w: 1600, h: 800, cost: 145 },
  { ...grades[3], id: "S05", w: 1500, h: 1000, cost: 250 },
];
export const demo = [
  { ...grades[0], w: 590, h: 390, qty: 2 },
  { ...grades[0], w: 390, h: 590, qty: 2 },
  { ...grades[1], w: 440, h: 500, qty: 2 },
];
import type { Order, Stock } from "./planner.ts";
export const scenarios: {
  name: string;
  orders: Order[];
  stock: Stock[];
  note: string;
}[] = [
  {
    name: "Remnant reuse",
    orders: demo,
    stock,
    note: "Compare R02 with S01. Turn off rotation to see the alternative layout.",
  },
  {
    name: "Rush order",
    stock: [{ ...stock[0], w: 1200, h: 800 }],
    orders: [
      { ...demo[0], qty: 4 },
      { ...demo[0], w: 1100, h: 500, qty: 1, urgent: true },
    ],
    note: "One plate, two competing orders. Clear Rush on B to compare total output.",
  },
  {
    name: "Grain & shortages",
    stock: [stock[1]],
    orders: [
      { ...demo[0], w: 700, h: 1100, qty: 1, locked: true },
      demo[2],
      { ...demo[0], w: 1500, qty: 1 },
    ],
    note: "Unlock A to allow rotation. B needs another grade and C needs larger stock.",
  },
  {
    name: "Shared plate",
    stock: [{ ...stock[0], w: 2400, h: 1200 }],
    orders: [
      { ...demo[0], w: 750, h: 500, qty: 3 },
      { ...demo[0], w: 500, h: 400, qty: 4 },
    ],
    note: "Two jobs share one plate. Raise the minimum reusable side to see which strips become scrap.",
  },
];
