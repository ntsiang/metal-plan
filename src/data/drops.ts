import type { Drop } from "../domain/models.ts";
// Local subset of the NoxDrops listing shape. No client, credentials or network.
const plate = {
  shape: "Plate",
  alloy: "6061",
  temper: "T651",
  dimensions: { unit: "in", thickness: 1, width: 12, length: 18 },
  available_quantity: 1,
  compliance: "Domestic",
  origin: "US",
  spec: "ASTM B209",
};
const response = {
  data: [
    { ...plate, drop_id: "D-204", unit_price: 105 },
    {
      ...plate,
      drop_id: "D-172",
      unit_price: 68,
      compliance: "Unknown",
      origin: null,
    },
    { ...plate, drop_id: "D-319", unit_price: 89 },
    {
      ...plate,
      drop_id: "D-452",
      unit_price: 32,
      alloy: "7075",
      available_quantity: 3,
      dimensions: { unit: "in", thickness: 0.5, width: 6, length: 10 },
    },
  ],
};
// These assumptions come from the scenario, separately from the stock listing.
const delivery: Record<string, { eta: string; mtr: boolean; freight: number }> =
  {
    "D-204": { eta: "2027-03-04", mtr: true, freight: 32 },
    "D-172": { eta: "2027-03-04", mtr: false, freight: 32 },
    "D-319": { eta: "2027-03-05", mtr: true, freight: 32 },
    "D-452": { eta: "2027-03-04", mtr: true, freight: 32 },
  };
export const drops: Drop[] = response.data.map((x) => ({
  id: x.drop_id,
  alloy: x.alloy,
  temper: x.temper,
  t: x.dimensions.thickness,
  w: x.dimensions.width,
  h: x.dimensions.length,
  qty: x.available_quantity,
  price: x.unit_price,
  compliance: x.compliance,
  origin: x.origin ?? "",
  spec: x.spec,
  ...delivery[x.drop_id],
}));
