import { Modal } from "./Modal.tsx";
import { date } from "../domain/calendar.ts";
import type { assess } from "../domain/decisions.ts";
import type { Work } from "../domain/models.ts";

export function Decision({
  option,
  w,
  qty,
  save,
  swap,
  close,
}: {
  option: ReturnType<typeof assess>;
  w: Work;
  qty: number;
  save: (w: Work, msg: string) => void;
  swap: (job: Work) => void;
  close: () => void;
}) {
  const { d, reasons, backup, swap: partner } = option;
  const technical = reasons.some((r) =>
    ["Alloy", "Temper", "Thickness", "Blank size", "Specification"].includes(
      String(r),
    ),
  );
  const documents = reasons.some((r) =>
    ["Compliance", "Origin", "Mill report"].includes(String(r)),
  );
  const task = technical
    ? "Engineering review"
    : documents
      ? "Document verification"
      : reasons.includes("Quantity")
        ? "Quantity review"
        : "Schedule review";
  return (
    <Modal
      name={(backup ? "Select backup" : "Review exception") + " · " + d.id}
      close={close}
    >
      <p>
        {w.id} · {d.alloy}-{d.temper} · {d.t} × {d.w} × {d.h}″ · {d.qty}{" "}
        available
      </p>
      <p>
        Estimated arrival {date(d.eta)} ·{" "}
        {d.qty >= qty &&
          "$" + (d.price * qty + d.freight) + " including freight · "}
        Shift {date(w.slot)}
      </p>
      {backup ? (
        <>
          <p>
            Plan around {d.id} instead of {w.po || "the current supply plan"}.
            This updates the expected arrival and marks the material inbound.
            Receiving and inspection are still required.
          </p>
          <p>
            Simulation only. Nothing is purchased or cancelled. Check the
            original order before buying.
          </p>
          <button
            className="primary"
            onClick={() => save(backup, d.id + " selected for " + w.id)}
          >
            Confirm backup
          </button>
        </>
      ) : (
        <>
          <p className="warn">Failed checks: {reasons.join(" · ")}</p>
          {documents && (
            <p>
              Ask for proof of origin, compliance and the mill report as
              applicable. The listing stays blocked until the requirements are
              met.
            </p>
          )}
          {technical && (
            <p>
              Get engineering approval before changing the work order. Use Edit
              plate requirement to enter an approved revision.
            </p>
          )}
          {reasons.includes("Quantity") && (
            <p>The job needs {qty} pieces. A partial lot cannot cover it.</p>
          )}
          {partner ? (
            <>
              <p>
                Move {w.id} to {date(partner.slot)} (due {date(w.due)}) and{" "}
                {partner.id} to {date(w.slot)} (due {date(partner.due)}) on{" "}
                {w.machine}. Both jobs fit. The original delivery also works, so
                no backup is needed.
              </p>
              <button className="primary" onClick={() => swap(partner)}>
                Confirm shift swap
              </button>
            </>
          ) : (
            <>
              {reasons.includes("Late arrival") && (
                <p>
                  No feasible swap resolves these checks. Review the schedule in
                  Production.
                </p>
              )}
              <p>
                Flag this for follow-up in this browser. No message is sent and
                no check is waived. A new flag replaces the previous one for
                this job.
              </p>
              <button
                onClick={() => {
                  close();
                  save({ ...w, review: task + " · " + d.id }, "Review flagged");
                }}
              >
                Flag for {task.toLowerCase()}
              </button>
            </>
          )}
        </>
      )}
      <button onClick={close}>Cancel</button>
    </Modal>
  );
}
