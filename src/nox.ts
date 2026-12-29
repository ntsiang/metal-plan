import type { Job } from "./buy.ts";
export const uat = "https://developer-api-uat.noxmetals.com";
export function plateLines(jobs: import("./buy.ts").Blank[]) {
  if (!Array.isArray(jobs) || !jobs.length || jobs.length > 30)
    throw Error("Choose 1–30 jobs.");
  return jobs.map((j, i) => {
    if (
      !j ||
      ![j.alloy, j.temper].every(
        (v) => typeof v === "string" && /^[a-zA-Z0-9-]{1,16}$/.test(v),
      ) ||
      ![j.t, j.w, j.h].every(
        (n) => Number.isFinite(n) && n > 0 && n <= 10000,
      ) ||
      !Number.isSafeInteger(j.qty) ||
      j.qty <= 0 ||
      j.qty > 10000
    )
      throw Error("Check plate specifications and quantity.");
    return {
      ref: "plate-" + (i + 1),
      product_type: "Plate",
      alloy: j.alloy,
      temper: j.temper,
      thickness: j.t,
      width: j.w,
      length: j.h,
      requested_quantity: j.qty,
    };
  });
}
export async function lookup(input: Job[], key: string, request = fetch) {
  const lines = plateLines(input);
  const headers = { "x-api-key": key, "Content-Type": "application/json" };
  async function get(path: string, body?: string) {
    const res = await request(uat + path, {
      method: body ? "POST" : "GET",
      redirect: "error",
      signal: AbortSignal.timeout(8000),
      headers: key ? headers : undefined,
      body,
    });
    if (!res.ok) throw Error("Sandbox HTTP " + res.status);
    return res.json();
  }
  if (!key)
    return {
      mode: "health",
      ok: (await get("/api/health")).status === "ok",
    } as const;
  if (!key.startsWith("nox_test_"))
    throw Error("Only sandbox credentials supported");
  const catalog = await get("/api/v1/materials?product_type=Plate");
  if (!Array.isArray(catalog.Plate)) throw Error("Invalid catalog");
  if (
    lines.some(
      (l) =>
        !catalog.Plate.some(
          (r: { code: string; tempers: string[] }) =>
            l.alloy === r.code &&
            Array.isArray(r.tempers) &&
            r.tempers.includes(l.temper),
        ),
    )
  )
    return { mode: "unsupported" } as const;
  const r = await get("/api/v1/prices", JSON.stringify({ lines }));
  if (
    !r.estimate ||
    r.currency !== "USD" ||
    !Array.isArray(r.lines) ||
    r.lines.length !== lines.length
  )
    throw Error("Invalid estimate");
  // A response can arrive in a different order. Bind totals by our own references.
  const byRef = new Map<string, Record<string, unknown>>();
  for (const item of r.lines) {
    if (typeof item?.ref !== "string" || byRef.has(item.ref))
      throw Error("Invalid line");
    byRef.set(item.ref, item);
  }
  const results = lines.map((l) => {
    const row = byRef.get(l.ref);
    if (!row) throw Error("Invalid line");
    if (
      row.ref !== l.ref ||
      typeof row.priced !== "boolean" ||
      (row.priced &&
        (!Number.isFinite(row.total) ||
          typeof row.total !== "number" ||
          row.total < 0))
    )
      throw Error("Invalid line");
    return {
      total: row.priced ? Number(row.total) : null,
      lead: typeof row.lead_time === "string" ? row.lead_time.slice(0, 80) : "",
      reason: typeof row.reason === "string" ? row.reason.slice(0, 160) : "",
    };
  });
  return { mode: "estimate", results } as const;
}

export async function stock(job: Job, key: string, request = fetch) {
  const [l] = plateLines([job]);
  if (!key.startsWith("nox_test_")) throw Error("Test key required");
  const query = new URLSearchParams({
    shape: "Plate",
    alloy: l.alloy,
    min_thickness: String(l.thickness),
    max_thickness: String(l.thickness),
    limit: "20",
  });
  const r = await request(uat + "/api/v1/drops?" + query, {
    headers: { "x-api-key": key },
    redirect: "error",
    signal: AbortSignal.timeout(8000),
  });
  if (!r.ok) throw Error("Sandbox HTTP " + r.status);
  const body = await r.json();
  if (!Array.isArray(body.data)) throw Error("Invalid stock response");
  function record(x: unknown): x is Record<string, unknown> {
    return typeof x === "object" && x !== null && !Array.isArray(x);
  }
  return (body.data as unknown[]).slice(0, 20).flatMap((x) => {
    if (
      !record(x) ||
      !record(x.dimensions) ||
      typeof x.available_quantity !== "number"
    )
      return [];
    const m = x?.dimensions;
    if (
      x?.shape !== "Plate" ||
      m?.unit !== "in" ||
      x.alloy !== l.alloy ||
      x.temper !== l.temper ||
      m.thickness !== l.thickness ||
      m.width !== l.width ||
      m.length !== l.length ||
      !Number.isSafeInteger(x.available_quantity) ||
      x.available_quantity < l.requested_quantity ||
      typeof x.drop_id !== "string"
    )
      return [];
    const field = (v: unknown) => (typeof v === "string" ? v.slice(0, 80) : "");
    return [
      {
        id: field(x.drop_id),
        qty: x.available_quantity,
        price:
          typeof x.unit_price === "number" &&
          Number.isFinite(x.unit_price) &&
          x.unit_price >= 0
            ? Number(x.unit_price)
            : null,
        origin: field(x.origin),
        spec: field(x.spec),
        compliance: field(x.compliance),
      },
    ];
  });
}
