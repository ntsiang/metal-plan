import { useState } from "react";
import { type Job } from "./buy.ts";
import { plateLines, type lookup } from "./nox.ts";

type Reply = Awaited<ReturnType<typeof lookup>> & { configured: boolean };
export function Supplier({ jobs }: { jobs: Job[] }) {
  const [reply, update] = useState<Reply>();
  const [msg, say] = useState("");
  const [busy, wait] = useState(false);
  async function check(estimate: boolean) {
    wait(true);
    say("");
    try {
      plateLines(jobs);
      const result = await fetch("/local/nox", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          estimate,
          jobs: jobs.map(({ alloy, temper, t, w, h, qty }) => ({
            alloy,
            temper,
            t,
            w,
            h,
            qty,
          })),
        }),
      });
      const data = await result.json();
      if (!result.ok) throw Error(data.error || "Sandbox unavailable");
      update(data);
    } catch (e) {
      update(undefined);
      say(e instanceof Error ? e.message : "Connection unavailable");
    } finally {
      wait(false);
    }
  }
  return (
    <article>
      <small>NOX / SANDBOX</small>
      <h3>Check supplier access</h3>
      <p>
        Check connectivity first. A test key enables catalog and price estimates
        for selected plates. No orders or quote requests are sent.
      </p>
      <button disabled={busy || !jobs.length} onClick={() => check(false)}>
        Check Nox sandbox
      </button>
      <div role="status">
        {busy
          ? "Checking…"
          : msg ||
            (!reply ? null : (
              <>
                {reply.mode === "health" && (
                  <p>
                    {reply.ok ? "Sandbox online" : "Health unconfirmed"} ·{" "}
                    {reply.configured
                      ? "Test key configured"
                      : "No test key · demo prices only"}
                  </p>
                )}
                {reply.mode === "unsupported" && (
                  <p>
                    Catalog mismatch. Check alloy and temper before pricing.
                  </p>
                )}
                {reply.mode === "estimate" && (
                  <>
                    <p>
                      Sandbox estimates · USD · excludes delivery · separate
                      from demo
                    </p>
                    {reply.results.map((r, i) => (
                      <p key={i}>
                        {jobs[i].id} ·{" "}
                        {r.total === null
                          ? "Unpriced"
                          : "$" + r.total.toFixed(2)}{" "}
                        {r.lead.replace(/_+/g, " ")}{" "}
                        {r.reason
                          ? " · Ask the supplier to review this line."
                          : ""}
                      </p>
                    ))}
                  </>
                )}
                {reply.configured && (
                  <button onClick={() => check(true)}>
                    Send plate specs for estimates
                  </button>
                )}
              </>
            ))}
      </div>
      <details>
        <summary>Preview data sent for pricing</summary>
        <p>
          Only dimensions in inches, alloy, temper, quantity and temporary line
          references leave the shop with a test key.
        </p>
        {jobs.map((j, i) => (
          <p key={j.id}>
            plate-{i + 1} · {j.alloy}-{j.temper} · {j.t} × {j.w} × {j.h} · Qty{" "}
            {j.qty}
          </p>
        ))}
      </details>
    </article>
  );
}
