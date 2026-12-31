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
    k:
      | "id"
      | "name"
      | "machine"
      | "slot"
      | "due"
      | "material"
      | "po"
      | "eta"
      | "qa",
    label: string,
    type = "text",
  ) {
    return (
      <label>
        {label}
        <input
          disabled={!!initial.po && ["id", "material", "po", "eta"].includes(k)}
          type={type}
          maxLength={80}
          value={Number.isNaN(w[k]) ? "" : w[k]}
          onChange={(e) => {
            error("");
            set({
              ...w,
              [k]: type === "number" ? e.target.valueAsNumber : e.target.value,
            });
          }}
        />
      </label>
    );
  }
  return (
    <Modal
      name={
        w.pending
          ? "New material request"
          : initial.id
            ? "Edit work order"
            : "Log existing order"
      }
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
          if (w.pending) {
            const form = new FormData(e.currentTarget);
            const grade = String(form.get("grade"));
            const stainless = grade === "304";
            next.plate = {
              alloy: grade,
              temper: stainless ? "Annealed" : "T651",
              qty: Number(form.get("Pieces")),
              t: Number(form.get("Thickness")),
              w: Number(form.get("Width")),
              h: Number(form.get("Length")),
              spec: stainless ? "ASTM A240" : "ASTM B209",
              origin: "US",
              compliance: "Domestic",
              mtr: true,
            };
            next.material =
              grade +
              "-" +
              next.plate.temper +
              " · " +
              next.plate.t +
              " × " +
              next.plate.w +
              " × " +
              next.plate.h +
              " in";
            if (next.slot > next.due)
              return error("Choose a shift on or before the deadline.");
          } else if (!next.po && !initial.id)
            return error(
              "Enter an existing purchase order or use Materials to source a new job.",
            );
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
          {w.pending ? (
            <>
              <label>
                Grade
                <select name="grade">
                  <option value="6061">6061-T651</option>
                  <option value="7075">7075-T651</option>
                  <option value="304">304 annealed</option>
                </select>
              </label>
              {["Thickness", "Width", "Length", "Pieces"].map((label, i) => (
                <label key={label}>
                  {label}
                  {i < 3 ? " (in)" : ""}
                  <input
                    name={label}
                    type="number"
                    step={i === 3 ? 1 : "any"}
                    defaultValue={[1, 12, 18, 1][i]}
                  />
                </label>
              ))}
              {field("qa", "Inspection time (business days)", "number")}
            </>
          ) : (
            <>
              {field("material", "Material / size")}
              {field("po", "Supplier / purchase order")}
              <label>
                Material status
                <select
                  disabled={!!initial.po}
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
            </>
          )}
        </div>
        {w.pending && (
          <p>
            US domestic plate with mill report. Aluminum uses ASTM B209 and
            stainless uses ASTM A240.
          </p>
        )}
        <p>One shift per machine per weekday. A new machine name adds a row.</p>
        {err && <p role="alert">{err}</p>}
        <div className="lineup">
          {initial.id && !initial.po && (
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
          <button className="primary">
            {w.pending ? "Save request" : "Save order"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
