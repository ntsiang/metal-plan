// A local projection of quote and shop data, not a network client.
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
export const jobs: Job[] = [
  {
    id: "J41",
    name: "Fixture base",
    alloy: "6061",
    temper: "T651",
    t: 1,
    w: 12,
    h: 18,
    qty: 1,
    by: "2027-03-04",
    mtr: true,
  },
  {
    id: "J42",
    name: "Clamp plates",
    alloy: "7075",
    temper: "T651",
    t: 0.5,
    w: 6,
    h: 10,
    qty: 4,
    by: "2027-03-08",
    mtr: true,
  },
];
export const today = "2027-03-01";
export const date = (s: string) =>
  new Date(s + "T00:00:00Z").toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
export function transit(ship: string, days: number) {
  const d = new Date(ship + "T00:00:00Z");
  if (
    !Number.isInteger(days) ||
    days < 0 ||
    days > 60 ||
    !Number.isFinite(d.valueOf())
  )
    throw Error("Invalid transit estimate");
  while (days > 0) {
    d.setUTCDate(d.getUTCDate() + 1);
    if (d.getUTCDay() % 6) days--;
  }
  return d.toISOString().slice(0, 10);
}
type Shipment = {
  quote_id: string;
  option_id: string;
  quote_expires_at: string;
  ship: string;
  days: number;
  material: number;
  freight: number;
  lines: (Blank & { id: string; cert: boolean })[];
};
export type Route = { name: string; legs: Shipment[] };
export function offers(
  verified: boolean,
  version: number,
  requirements = jobs,
): Route[] {
  const cut = (job: Job) => ({ ...job, cert: true });
  const cutCost = (job: Job) => {
    const original = jobs.find((item) => item.id === job.id);
    if (original && matchesBlank(job, original))
      return job.id === "J41" ? 170 : 250;
    return Math.round(
      55 + job.qty * job.t * job.w * job.h * (job.alloy === "7075" ? 1.6 : 1.1),
    );
  };
  const dropJob = requirements.find((job) => matchesBlank(job, jobs[0]));
  const expires = version ? "2027-03-01T12:00:00Z" : "2027-03-01T10:00:00Z";
  const batch: Shipment = {
    quote_id: "Q80-" + version,
    option_id: "ground",
    quote_expires_at: expires,
    ship: "2027-03-03",
    days: 2,
    material:
      requirements.reduce((cost, job) => cost + cutCost(job), 0) + version * 12,
    freight: 35,
    lines: requirements.map(cut),
  };
  const drop: Shipment = {
    quote_id: "D17-" + version,
    option_id: "local",
    quote_expires_at: expires,
    ship: "2027-03-02",
    days: 1,
    material: 105,
    freight: 32,
    lines: [{ ...jobs[0], id: dropJob?.id ?? jobs[0].id, cert: verified }],
  };
  const balance: Shipment = {
    ...batch,
    quote_id: "Q81-" + version,
    material: requirements
      .filter((job) => job !== dropJob)
      .reduce((cost, job) => cost + cutCost(job), 0),
    freight: 45,
    lines: requirements.filter((job) => job !== dropJob).map(cut),
  };
  return [
    { name: "Ground", legs: [batch] },
    {
      name: "Express",
      legs: [{ ...batch, option_id: "express", days: 1, freight: 108 }],
    },
    ...(dropJob
      ? [
          {
            name: balance.lines.length ? "Drop + cut" : "Drop only",
            legs: balance.lines.length ? [drop, balance] : [drop],
          },
        ]
      : []),
  ];
}
export const sum = (r: Route) =>
  r.legs.reduce((s, l) => s + l.material + l.freight, 0);
function matchesBlank(a: Blank, b: Blank) {
  return (["alloy", "temper", "t", "w", "h", "qty"] as const).every(
    (key) => a[key] === b[key],
  );
}

export function assess(
  route: Route,
  requirements: Job[],
  now: string,
  delay = 0,
) {
  const blocks: string[] = [];
  const lines = route.legs.flatMap((l) => l.lines);
  if (lines.length !== requirements.length || !requirements.length)
    blocks.push("Check order coverage");
  for (const l of route.legs) {
    if (!(Date.parse(l.quote_expires_at) > Date.parse(now)))
      blocks.push("Quote expired");
  }
  const arrivals = requirements.map((j) => {
    const leg = route.legs.find((l) => l.lines.some((x) => x.id === j.id));
    const item = leg?.lines.find((x) => x.id === j.id);
    if (!leg || !item || lines.filter((x) => x.id === j.id).length !== 1) {
      blocks.push(j.id + " · check quantity");
      return "";
    }
    if (!matchesBlank(j, item)) blocks.push(j.id + " · specification mismatch");
    if (
      !j.name.trim() ||
      !j.alloy.trim() ||
      !j.temper.trim() ||
      [j.t, j.w, j.h].some((value) => !Number.isFinite(value) || value <= 0) ||
      !Number.isInteger(j.qty) ||
      j.qty <= 0 ||
      !Number.isFinite(leg.material)
    )
      blocks.push(j.id + " · complete job requirements");
    if (j.mtr && !item.cert) blocks.push(j.id + " · mill report pending");
    const eta = transit(leg.ship, leg.days + delay);
    if (
      !j.by ||
      j.by < today ||
      j.by > "2027-03-31" ||
      !/^2027-03-(0[1-9]|[12][0-9]|3[01])$/.test(j.by)
    )
      blocks.push(j.id + " · set March date");
    else if (eta > j.by) blocks.push(j.id + " · late");
    return eta;
  });
  return { ...route, arrivals, blocks: [...new Set(blocks)], cost: sum(route) };
}
export function evaluate(
  req: Job[],
  verified: boolean,
  version: number,
  now: string,
  split: boolean,
) {
  const options = offers(verified, version, req).map((r) =>
    assess(r, req, now),
  );
  for (const r of options)
    if (!split && r.legs.length > 1) r.blocks.push("Single shipment only");
  const pick = options
    .filter((r) => !r.blocks.length)
    .sort((a, b) => a.cost - b.cost || a.legs.length - b.legs.length)[0];
  return { options, pick };
}
