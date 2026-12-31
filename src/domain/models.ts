export type Blank = {
  alloy: string;
  temper: string;
  t: number;
  w: number;
  h: number;
  qty: number;
};
export type Job = Blank & {
  id: string;
  name: string;
  by: string;
  mtr: boolean;
};
export type Spec = Blank & {
  compliance: string;
  origin: string;
  spec: string;
  mtr: boolean;
};
export type Work = {
  plate?: Spec;
  id: string;
  name: string;
  machine: string;
  slot: string;
  due: string;
  po: string;
  material: string;
  eta: string;
  qa: number;
  state: "Ready" | "Inbound" | "Hold";
};

export type Drop = Spec & {
  id: string;
  price: number;
  eta: string;
  freight: number;
};
