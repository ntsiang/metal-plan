import { useState } from "react";
import { checks, cleared } from "../domain/supply.ts";
import { requirement } from "../data/samples.ts";
import type { Work } from "../domain/models.ts";
export function Inspection({
  job,
  release,
}: {
  job: Work;
  release: () => void;
}) {
  const [ticks, set] = useState<boolean[]>([]);
  const report = requirement(job)?.mtr ?? true;
  return (
    <details className="material-options">
      <summary>Receiving and inspection</summary>
      {checks.slice(0, report ? 4 : 3).map((text, i) => (
        <label key={text}>
          <input
            type="checkbox"
            checked={!!ticks[i]}
            onChange={(e) => {
              const next = ticks.slice();
              next[i] = e.target.checked;
              set(next);
            }}
          />
          {text}
        </label>
      ))}
      <button disabled={!cleared(ticks, report)} onClick={release}>
        Release kit
      </button>
    </details>
  );
}
