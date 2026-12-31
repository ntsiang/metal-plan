import { useState } from "react";
import type { Work } from "../domain/models.ts";
import { validate } from "../domain/board.ts";
import { Modal } from "./Modal.tsx";
export function WorkOrderEditor({
  initial,
  list,
  save,
  remove,
  close,
}: {
  initial: Work;
  list: Work[];
  save: (w: Work) => void;
  remove: () => void;
  close: () => void;
}) {
  const [w, set] = useState(initial),
    [err, error] = useState(""),
    [confirm, ask] = useState(false);
  function field(
    k: Exclude<keyof Work, "state" | "plate">,
    label: string,
    type = "text",
  ) {
    return (
      <label>
        {label}
        <input
          type={type}
          maxLength={80}
          value={Number.isNaN(w[k]) ? "" : w[k]}
          onChange={(e) => {
            error("");
            set({
              ...w,
              ...(k === "material"
                ? {
                    plate: undefined,
                    backup: undefined,
                    review: undefined,
                    ...(w.backup ? { eta: "" } : {}),
                    ...(initial.id ? { state: "Hold" as const } : {}),
                  }
                : {}),
              [k]: type === "number" ? e.target.valueAsNumber : e.target.value,
            });
          }}
        />
      </label>
    );
  }
  return (
    <Modal
      name={initial.id ? "Edit work order" : "New work order"}
      close={close}
    >
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          const next = {
            ...w,
            id: w.id.trim(),
            material: w.material.trim(),
            po: w.po.trim(),
            machine: w.machine.trim().toUpperCase(),
            name: w.name.trim(),
          };
          const msg = validate(
            next,
            list.filter((x) => x.id !== initial.id),
          );
          if (msg) error(msg);
          else save(next);
        }}
      >
        <div className="fields">
          {field("id", "Job ID")}
          {field("name", "Part name")}
          {field("machine", "Machine")}
          {field("slot", "Scheduled shift", "date")}
          {field("due", "Finish by", "date")}
          {field("material", "Material / size")}
          {field("po", "Supplier / purchase order")}
          <label>
            Material status
            <select
              value={w.state}
              onChange={(e) =>
                set({ ...w, state: e.target.value as Work["state"] })
              }
            >
              {["Ready", "Inbound", "Hold"].map((x) => (
                <option
                  disabled={
                    x === "Ready" &&
                    (initial.state !== "Ready" ||
                      initial.material !== w.material)
                  }
                  key={x}
                >
                  {x}
                </option>
              ))}
            </select>
          </label>
          {w.state === "Inbound" && (
            <>
              {field("eta", "Expected arrival", "date")}
              {field("qa", "Inspection time (business days)", "number")}
            </>
          )}
        </div>
        <p>One shift per machine per weekday. A new machine name adds a row.</p>
        {err && <p role="alert">{err}</p>}
        <div className="lineup">
          {initial.id && (
            <button
              className="danger"
              type="button"
              onClick={() => (confirm ? remove() : ask(true))}
            >
              {confirm ? "Confirm removal" : "Remove"}
            </button>
          )}
          <button type="button" onClick={close}>
            Cancel
          </button>
          <button className="primary">Save order</button>
        </div>
      </form>
    </Modal>
  );
}
